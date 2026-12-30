import { Fragment, type JSX, type ReactNode } from "react";
import Image from "next/image";
import { localizedPath, type Locale } from "@/i18n/routing";
import { isolateTechnicalValues } from "@/i18n/technical-values";
import { editorial } from "@/i18n/editorial";
import { DEFAULT_SITE_URL } from "@/lib/site-identity";
import {
  plainTextFromEditorHtml,
  readStoredArticleContent,
  sanitizeArticleInlineHtml,
} from "@/lib/article-content-server";
import { isSafeArticleImageUrl, readArticleTable, type ArticleListItem } from "@/lib/article-content";
import { canOptimizeImage } from "@/lib/image-optimization";
import { articlePhotoLabels, photoLabel } from "@/data/article-photo-labels";
import tableStyles from "./article-tables.module.css";
import editorialStyles from "./metal-editorial.module.css";

export function headingId(value: string, index: number) {
  const base = plainTextFromEditorHtml(value)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || `section-${index + 1}`;
}

export function articleHeadingIds(blocks: ReturnType<typeof readStoredArticleContent>["blocks"]) {
  const used = new Set<string>();
  return blocks.map((block, index) => {
    if (block.type !== "header") return "";
    const base = headingId(String(block.data.text ?? ""), index);
    let id = base;
    let suffix = 2;
    while (used.has(id)) id = `${base}-${suffix++}`;
    used.add(id);
    return id;
  });
}

function inlineHtml(value: unknown, locale: Locale) {
  const html = sanitizeArticleInlineHtml(value);
  // The CMS stores both root-relative and absolute internal links in Editor.js text.
  const localized = html.replace(/(<a\b[^>]*?\shref=")([^"]+)"/g, (_, prefix: string, href: string) => {
    const path = href.startsWith(DEFAULT_SITE_URL + "/") ? href.slice(DEFAULT_SITE_URL.length) : href;
    // The backlit facade guide cites the old catalog for its panel and finish options.
    const target = localizedPath(locale, path === "/products" ? "/capabilities/storefront-facades" : path);
    return prefix + (target === path ? href : target) + '"';
  });
  return locale === "ar" ? isolateTechnicalValues(localized) : localized;
}

function listItems(items: ArticleListItem[], ordered: boolean, locale: Locale): JSX.Element[] {
  return items.map((item, index) => {
    const content = typeof item === "string" ? item : item.content || "";
    const nested = typeof item === "string" ? undefined : item.items;
    const NestedTag = ordered ? "ol" : "ul";

    return (
      <li key={index}>
        <span dangerouslySetInnerHTML={{ __html: inlineHtml(content, locale) }} />
        {nested?.length ? <NestedTag>{listItems(nested, ordered, locale)}</NestedTag> : null}
      </li>
    );
  });
}

export function RichContentRenderer({
  content,
  headingIds,
  locale = "en",
  fallbackImageAlt = "Article illustration",
  insertBeforeHeading,
}: {
  content: string;
  headingIds?: string[];
  locale?: Locale;
  fallbackImageAlt?: string;
  insertBeforeHeading?: { id: string; content: ReactNode };
}) {
  const data = readStoredArticleContent(content);
  const ids = headingIds ?? articleHeadingIds(data.blocks);

  const rendered = data.blocks.map((block, index) => {
    const key = block.id || `${block.type}-${index}`;

    if (block.type === "paragraph") {
      const table = readArticleTable(block.data.text);
      if (table) {
        return (
          <div key={key} className={editorialStyles.tableWrap} data-hint={editorial(locale)("scrollTable")}>
            <table>
              <thead><tr>{table.headings.map((cell, column) => (
                <th key={column} scope="col" dangerouslySetInnerHTML={{ __html: inlineHtml(cell, locale) }} />
              ))}</tr></thead>
              <tbody>{table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, column) => {
                  const Cell = column === 0 ? "th" : "td";
                  return <Cell key={column} scope={column === 0 ? "row" : undefined}
                    dangerouslySetInnerHTML={{ __html: inlineHtml(cell, locale) }} />;
                })}</tr>
              ))}</tbody>
            </table>
          </div>
        );
      }
      return (
        <p
          key={key}
          dangerouslySetInnerHTML={{ __html: inlineHtml(block.data.text, locale) }}
        />
      );
    }

    if (block.type === "header") {
      const html = inlineHtml(block.data.text, locale);
      const level = Math.max(2, Math.min(4, Number(block.data.level) || 2));
      const id = ids[index];

      if (level === 3) {
        return <h3 key={key} id={id} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      if (level === 4) {
        return <h4 key={key} id={id} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      return <h2 key={key} id={id} dangerouslySetInnerHTML={{ __html: html }} />;
    }

    if (block.type === "list") {
      const items = (block.data.items as ArticleListItem[]) || [];
      if (block.id === "capacity-definitions-20261003") {
        return <table key={key} className={tableStyles.definitionTable}>
          <caption>Shot glass capacity definitions</caption>
          <thead><tr><th scope="col">Term</th><th scope="col">Meaning</th></tr></thead>
          <tbody>{items.map((item, row) => {
            const text = plainTextFromEditorHtml(typeof item === "string" ? item : item.content);
            const separator = text.indexOf(":");
            return <tr key={row}><th scope="row">{text.slice(0, separator)}</th><td>{text.slice(separator + 1).trim()}</td></tr>;
          })}</tbody>
        </table>;
      }
      return block.data.style === "ordered" ? (
        <ol key={key}>{listItems(items, true, locale)}</ol>
      ) : (
        <ul key={key}>{listItems(items, false, locale)}</ul>
      );
    }

    if (block.type === "quote") {
      const caption = inlineHtml(block.data.caption, locale);
      return (
        <blockquote
          key={key}
          className={block.data.alignment === "center" ? "text-center" : undefined}
        >
          <p dangerouslySetInnerHTML={{ __html: inlineHtml(block.data.text, locale) }} />
          {caption ? <cite dangerouslySetInnerHTML={{ __html: caption }} /> : null}
        </blockquote>
      );
    }

    if (block.type === "delimiter") {
      return <hr key={key} />;
    }

    if (block.type === "image") {
      const file = block.data.file as { url?: unknown } | undefined;
      const url = typeof file?.url === "string" ? file.url.trim() : "";
      if (!url || !isSafeArticleImageUrl(url)) return null;
      const captionHtml = inlineHtml(block.data.caption, locale);
      const captionText = plainTextFromEditorHtml(block.data.caption);
      const annotation = articlePhotoLabels.get(url);
      return (
        <figure
          key={key}
          className={block.data.withBackground ? "article-image-with-background" : undefined}
        >
          <div className={[
            annotation && editorialStyles.annotatedPhoto,
            block.data.withBorder && "article-image-with-border",
          ].filter(Boolean).join(" ") || undefined}>
            <Image
              src={url}
              alt={captionText || fallbackImageAlt}
              width={annotation?.width ?? 1200}
              height={annotation?.height ?? 800}
              unoptimized={!canOptimizeImage(url)}
              sizes="(max-width: 768px) 100vw, 768px"
              className="h-auto w-full rounded-xl object-cover"
            />
            {annotation?.labels.map(({ text, x, y, alignLeft }) => (
              <span
                key={text}
                aria-hidden="true"
                className={editorialStyles.photoLabel}
                data-left={alignLeft}
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                {photoLabel(locale, text)}
              </span>
            ))}
          </div>
          {captionHtml ? (
            <figcaption dangerouslySetInnerHTML={{ __html: captionHtml }} />
          ) : null}
        </figure>
      );
    }

    return null;
  });
  if (!insertBeforeHeading) return rendered;
  const index = ids.indexOf(insertBeforeHeading.id);
  const position = index < 0 ? rendered.length : index;
  return [...rendered.slice(0, position), <Fragment key="article-product-insertion">{insertBeforeHeading.content}</Fragment>, ...rendered.slice(position)];
}

export const ArticleContentRenderer = RichContentRenderer;
