import { htmlToText } from "html-to-text";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";

export const maxMailboxHtmlLength = 512 * 1024;
const inlineDomain = "@guoyao.inline";
const uuid = z.uuid();

export function inlineContentId(id: string) {
  return uuid.safeParse(id).success ? id.toLowerCase() + inlineDomain : null;
}

function cidFromSource(source: string | undefined) {
  if (!source) return null;
  const normalized = source.trim().toLowerCase();
  if (!normalized.startsWith("cid:") || !normalized.endsWith(inlineDomain)) return null;
  return inlineContentId(normalized.slice(4, -inlineDomain.length));
}

function allowedHref(input: string | undefined) {
  const href = input?.trim();
  if (!href || href.length > 2048 || /[\\\s\u0000-\u001f\u007f]/u.test(href)) return null;
  if (!/^(?:https?:\/\/|mailto:[^?\s])/i.test(href) || !URL.canParse(href)) return null;
  const url = new URL(href);
  return url.username || url.password ? null : href;
}

function cleanMailboxHtml(source: string, resolveImage: (cid: string) => string | null, mode: "stored" | "delivery" | "preview") {
  const contentIds = new Set<string>();
  let invalidCid = false;
  let hasText = false;
  const html = sanitizeHtml(source, {
    allowedTags: ["div", "p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "blockquote", "a", "img"],
    allowedAttributes: { a: ["href", "target", "rel"], img: mode === "delivery" ? ["src", "alt", "style"] : ["src", "alt"] },
    allowedSchemesByTag: { a: ["http", "https", "mailto"], img: ["cid"] },
    allowProtocolRelative: false, nestingLimit: 64,
    nonTextTags: ["script", "style", "textarea", "option", "template", "iframe", "object", "svg", "math", "noscript"],
    transformTags: {
      a: (_tag, attrs) => {
        const href = allowedHref(attrs.href);
        const attribs: Record<string, string> = {};
        if (href) {
          attribs.href = href;
          if (mode === "preview") { attribs.target = "_blank"; attribs.rel = "noopener noreferrer"; }
        }
        return { tagName: href ? "a" : "span", attribs };
      },
      img: (_tag, attrs) => {
        const id = cidFromSource(attrs.src);
        if (!id && /^cid:/i.test(attrs.src?.trim() ?? "")) invalidCid = true;
        const src = id && resolveImage(id);
        const attribs: Record<string, string> = {};
        if (src) {
          attribs.src = src;
          attribs.alt = (attrs.alt || "Image").replace(/[\u0000-\u001f\u007f]/gu, " ").slice(0, 200);
          if (mode === "delivery") attribs.style = "max-width:100%;height:auto";
        }
        return { tagName: "img", attribs };
      },
    },
    exclusiveFilter: (frame) => {
      if (frame.tag !== "img") return false;
      if (!frame.attribs.src) return true;
      const cid = cidFromSource(frame.attribs.src);
      if (cid) contentIds.add(cid);
      return false;
    },
    textFilter: (escaped) => {
      if (escaped.replace(/[\s\u200b\ufeff]/gu, "")) hasText = true;
      return escaped;
    },
  });
  return { html, contentIds, hasText, invalidCid };
}

export function sanitizeOutboundHtml(source: string) {
  const { html, contentIds, hasText, invalidCid } = cleanMailboxHtml(source, (id) => "cid:" + id, "stored");
  const text = hasText || contentIds.size ? htmlToText(html, {
    wordwrap: false, limits: { maxInputLength: maxMailboxHtmlLength, maxDepth: 70, maxChildNodes: 100_000 },
    selectors: [{ selector: "img", format: "inlineString", options: { string: "[Image]" } }],
  }).trim() : "";
  return { html, text, contentIds, invalidCid };
}

/** Recipient-only image sizing stays outside the saved body and the idempotency hash. */
export function renderDeliveryHtml(bodyHtml: string) {
  return cleanMailboxHtml(bodyHtml, (cid) => "cid:" + cid, "delivery").html;
}

/** Only CID images owned by the already-authorized message can become private preview URLs. */
export function renderMailboxHtml(bodyHtml: string, attachments: ReadonlyArray<{ id: string; contentId: string | null }>) {
  if (bodyHtml.length > maxMailboxHtmlLength) return "";
  const urls = new Map<string, string>();
  for (const file of attachments) {
    if (file.contentId && /^[a-z\d_-]{1,128}$/i.test(file.id)) {
      urls.set(file.contentId.toLowerCase(), "/api/admin/mailbox/attachments/" + encodeURIComponent(file.id) + "?inline=1");
    }
  }
  return cleanMailboxHtml(bodyHtml, (id) => urls.get(id) ?? null, "preview").html;
}
