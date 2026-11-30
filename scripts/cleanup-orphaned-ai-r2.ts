import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import dotenv from "dotenv";
import { Client } from "pg";

const prefix = "case-studies/";
const legacyImageName = /-(?:gy-|g0)[^/]*\.webp$/i;
const reportPath = "output/seo-stage3/r2-cleanup-dry-run.json";
const cutoverAuditPath = "output/seo-stage2/after-deploy.json";
const day = 24 * 60 * 60 * 1000;
const contentChunkSize = 8_000;
const editorialSources = ["CaseStudy", "BlogPost"] as const;

type EditorialRow = {
  source: (typeof editorialSources)[number];
  slug: string;
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED";
  currentlyPublished: boolean;
  coverImage: string | null;
  content: string;
};

type InventoryObject = {
  key: string;
  bytes: number;
  lastModified: string | null;
};

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value || value === "CHANGE_ME") throw new Error(`Missing ${name}`);
  return value;
}

async function readEditorialReferences() {
  const db = new Client({
    connectionString: required("DATABASE_URL"),
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
    query_timeout: 20_000,
  });
  await db.connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const context = await db.query<{ name: string; schema: string; readOnly: string }>(`
      SELECT current_database() AS name, current_schema() AS schema,
        current_setting('transaction_read_only') AS "readOnly"
    `);
    const target = context.rows[0];
    if (target?.name !== "guoyao" || target.schema !== "public" || target.readOnly !== "on") {
      throw new Error("Expected a read-only transaction in the Guoyao public schema");
    }
    const rows: EditorialRow[] = [];
    for (const source of editorialSources) {
      const result = await db.query<Omit<EditorialRow, "source" | "content"> & { contentLength: number }>(`
        SELECT slug, status, "coverImage", length(content::text) AS "contentLength",
          COALESCE(status = 'PUBLISHED' AND "publishedAt" <= CURRENT_TIMESTAMP AT TIME ZONE 'UTC', false)
            AS "currentlyPublished"
        FROM public."${source}"
        ORDER BY slug
      `);
      // Bound each response while retaining the same editorial snapshot across all reads.
      for (const { contentLength, ...row } of result.rows) {
        let content = "";
        for (let offset = 1; offset <= contentLength; offset += contentChunkSize) {
          const chunk = await db.query<{ content: string }>(`
            SELECT substring(content::text FROM $2::integer FOR $3::integer) AS content
            FROM public."${source}" WHERE slug = $1
          `, [row.slug, offset, contentChunkSize]);
          content += chunk.rows[0].content;
        }
        if ([...content].length !== contentLength) throw new Error(`Incomplete content for ${source}/${row.slug}`);
        rows.push({ source, ...row, content });
      }
    }
    await db.query("ROLLBACK");
    return rows;
  } finally {
    await db.end();
  }
}

async function listLegacyImages() {
  const bucket = required("R2_BUCKET_NAME");
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${required("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: required("R2_ACCESS_KEY_ID"),
      secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
    },
  });

  const objects: InventoryObject[] = [];
  let scanned = 0;
  let token: string | undefined;
  try {
    do {
      const page = await client.send(new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: token,
      }));
      for (const object of page.Contents ?? []) {
        const key = object.Key;
        if (!key?.startsWith(prefix)) throw new Error("R2 returned a key outside the requested prefix");
        scanned++;
        if (!legacyImageName.test(key.slice(key.lastIndexOf("/") + 1))) continue;
        if (object.Size === undefined) throw new Error(`R2 did not report the size for ${key}`);
        objects.push({
          key,
          bytes: object.Size,
          lastModified: object.LastModified?.toISOString() ?? null,
        });
      }
      const nextToken = page.NextContinuationToken;
      if (page.IsTruncated && (!nextToken || nextToken === token)) {
        throw new Error("Incomplete R2 inventory pagination");
      }
      token = page.IsTruncated ? nextToken : undefined;
    } while (token);
    return { scanned, objects };
  } finally {
    client.destroy();
  }
}

function normalizeReference(value: string) {
  // Keep objects that appear in stored prose as well as actual image blocks.
  // Normalize common URL escapes without rejecting an entire document on stray percent signs.
  return value
    .replace(/\\+u([0-9a-f]{4})/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/\\+\//g, "/")
    .replace(/%([0-9a-f]{2})/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&#(?:x([0-9a-f]{1,4})|(\d{1,5}));|&sol;/gi, (_, hex?: string, decimal?: string) =>
      hex ? String.fromCharCode(parseInt(hex, 16)) : decimal ? String.fromCharCode(Number(decimal)) : "/");
}

async function readCutoverAudit(now: Date) {
  let source: string;
  try {
    source = await readFile(cutoverAuditPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const audit = JSON.parse(source.replace(/^\uFEFF/, "")) as {
    checkedAt?: string;
    origin?: string;
    findings?: unknown[];
  };
  const checkedAt = new Date(audit.checkedAt ?? "");
  if (audit.origin !== "https://www.guoyaometal.com" || !Array.isArray(audit.findings) ||
    audit.findings.length > 0 || !Number.isFinite(checkedAt.getTime()) || checkedAt > now) {
    return null;
  }
  return {
    audit: cutoverAuditPath,
    verifiedAt: checkedAt.toISOString(),
    sevenDayThreshold: new Date(checkedAt.getTime() + 7 * day).toISOString(),
    fourteenDayThreshold: new Date(checkedAt.getTime() + 14 * day).toISOString(),
    hasElapsedSevenDays: now.getTime() - checkedAt.getTime() >= 7 * day,
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--dry-run")) {
    throw new Error("Usage: npx tsx scripts/cleanup-orphaned-ai-r2.ts [--dry-run]");
  }

  dotenv.config({ path: ".env.local", quiet: true });
  dotenv.config({ path: ".env", quiet: true, override: false });
  const mediaOrigin = new URL(required("R2_PUBLIC_URL")).origin;
  if (mediaOrigin !== "https://media.guoyaometal.com") throw new Error("Expected the Guoyao media origin");

  const now = new Date();
  const [rows, inventory, cutover] = await Promise.all([
    readEditorialReferences(),
    listLegacyImages(),
    readCutoverAudit(now),
  ]);
  const normalized = rows.map(({ content, coverImage, ...row }) => ({
    ...row,
    coverImage: normalizeReference(coverImage ?? ""),
    content: normalizeReference(content),
  }));

  const matches = inventory.objects.map((object) => {
    const references = normalized.flatMap(({ source, slug, status, currentlyPublished, coverImage, content }) => {
      const fields = [
        ...(coverImage.includes(object.key) ? ["coverImage"] : []),
        ...(content.includes(object.key) ? ["content"] : []),
      ];
      return fields.length ? [{ source, slug, status, fields, currentlyPublished }] : [];
    });
    const classification = references.some(({ status }) => status === "PUBLISHED")
      ? "published-reference"
      : references.length ? "draft-or-archived-reference" : "no-editorial-reference";
    return { ...object, classification, references };
  });

  const countBytes = (items: readonly InventoryObject[]) => ({
    count: items.length,
    bytes: items.reduce((sum, item) => sum + item.bytes, 0),
  });
  const report = {
    mode: "dry-run",
    checkedAt: now.toISOString(),
    cutover,
    inventory: { prefix, mediaOrigin, objectsScanned: inventory.scanned, ...countBytes(matches) },
    database: {
      isolation: "repeatable-read",
      readOnly: true,
      caseStudyRows: rows.filter(({ source }) => source === "CaseStudy").length,
      blogPostRows: rows.filter(({ source }) => source === "BlogPost").length,
    },
    summary: {
      publishedReference: countBytes(matches.filter(({ classification }) => classification === "published-reference")),
      currentlyPublishedReference: countBytes(matches.filter(({ references }) => references.some(({ currentlyPublished }) => currentlyPublished))),
      draftOrArchivedReference: countBytes(matches.filter(({ classification }) => classification === "draft-or-archived-reference")),
      noEditorialReference: countBytes(matches.filter(({ classification }) => classification === "no-editorial-reference")),
      deleted: 0,
    },
    objects: matches,
  };

  await mkdir(dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ ...report.summary, report: reportPath }));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Failed to inventory legacy case images";
  console.error(message.replace(/postgres(?:ql)?:\/\/[^\s"']+/g, "[redacted]"));
  process.exitCode = 1;
});
