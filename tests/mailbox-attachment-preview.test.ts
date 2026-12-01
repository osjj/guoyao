import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import sharp from "sharp";
import ts from "typescript";
import { verifiedInlineImageMime } from "../src/lib/mailbox/inline-image";

function load<T>(path: string, dependencies: Record<string, unknown>): T {
  const source = ts.transpileModule(readFileSync(resolve(path), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exported = {};
  runInNewContext(source, {
    exports: exported, URL, Response, Uint8Array,
    require: (name: string) => {
      if (!Object.hasOwn(dependencies, name)) throw new Error("Unexpected test dependency: " + name);
      return dependencies[name];
    },
  });
  return exported as T;
}

type GetAttachment = (request: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>;

test("private mail images require authentication, an outgoing CID attachment and matching raster bytes", async () => {
  const account = "sales@example.test";
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: "red" } }).png().toBuffer();
  let authenticated = false;
  let bytes = png;
  let mimeType = "image/png";
  let queried = 0;
  const http = load("src/lib/mailbox/http.ts", {
    "server-only": {}, "@/lib/admin-auth": { getCurrentAdmin: () => authenticated ? { id: "admin" } : null },
  });
  const { GET } = load<{ GET: GetAttachment }>("src/app/api/admin/mailbox/attachments/[id]/route.ts", {
    "@/lib/mailbox/config": { mailboxAddress: () => account }, "@/lib/mailbox/http": http,
    "@/lib/mailbox/inline-image": { verifiedInlineImageMime },
    "@/lib/prisma": { prisma: { mailAttachment: { findFirst: ({ where }: {
      where: { id: string; message: { account: string; direction?: string }; contentId?: { not: null } };
    }) => {
      queried++;
      assert.equal(where.message.account, account);
      if (where.contentId) {
        assert.equal(where.message.direction, "OUTBOUND");
        assert.equal(where.contentId.not, null);
        if (where.id !== "inline-image") return null;
      }
      return { filename: "报价.pdf", content: bytes, mimeType };
    } } } },
  });
  const get = (id: string, inline: boolean) => GET(new Request("https://example.test/file" + (inline ? "?inline=1" : "")), { params: Promise.resolve({ id }) });

  assert.equal((await get("inline-image", true)).status, 401);
  assert.equal(queried, 0);
  authenticated = true;
  assert.equal((await get("ordinary-file", true)).status, 404);
  const preview = await get("inline-image", true);
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("Content-Type"), "image/png");
  assert.equal(preview.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(preview.headers.get("Cache-Control"), "private, no-store");
  assert.match(preview.headers.get("Content-Disposition") || "", /^inline;/);
  assert.deepEqual(Buffer.from(await preview.arrayBuffer()), png);
  mimeType = "image/jpeg";
  assert.equal((await get("inline-image", true)).status, 415);
  mimeType = "image/png";
  bytes = Buffer.from("Not an image");
  assert.equal((await get("inline-image", true)).status, 415);

  const download = await get("ordinary-file", false);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get("Content-Type"), "application/octet-stream");
  assert.match(download.headers.get("Content-Disposition") || "", /^attachment;/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes);
});
