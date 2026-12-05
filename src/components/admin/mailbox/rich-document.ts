import {
  mailSignatureBrand, mailSignatureContacts, mailSignatureDescriptor, mailSignatureLogoAlt,
  mailSignatureLogoCid, mailSignatureLogoHeight, mailSignatureLogoPath, mailSignatureLogoWidth, mailSignatureMarker,
} from "@/lib/mailbox/signature";

export type RichEditorValue = { html: string; text: string; inlineIds: string[] };
export const richTextLimit = 100_000;
export const richHtmlLimit = 512 * 1024;
export const inlineImageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const inlineCid = /^cid:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})@guoyao\.inline$/i;
const inlineId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowed = new Set(["strong", "em", "u", "p", "div", "br", "ul", "ol", "li", "blockquote"]);
const discard = new Set(["script", "style", "template", "svg", "math", "iframe", "object", "embed", "link", "base", "meta", "title", "noscript", "audio", "video"]);

export function linkUrl(value: string) {
  if (/[\s\u0000-\u001f\u007f]/u.test(value) || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:", "mailto:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function editorImage(id: string, name: string, owner = document) {
  const img = owner.createElement("img");
  img.dataset.inlineId = id;
  img.alt = name.slice(0, 240) || "Inline image";
  img.draggable = false;
  return img;
}

const signatureLogoSource = `cid:${mailSignatureLogoCid}`;
export const signatureSelector = `div[data-mail-signature="${mailSignatureMarker}"]`;

function signatureLogo(owner: Document, serialized = false) {
  const image = owner.createElement("img");
  image.alt = mailSignatureLogoAlt;
  if (serialized) {
    image.setAttribute("src", signatureLogoSource);
  } else {
    image.setAttribute("src", mailSignatureLogoPath);
    image.dataset.mailSignatureLogo = mailSignatureMarker;
    image.width = mailSignatureLogoWidth;
    image.height = mailSignatureLogoHeight;
    image.draggable = false;
  }
  return image;
}

export function signatureContent() {
  const signature = document.createElement("div");
  signature.dataset.mailSignature = mailSignatureMarker;

  const greeting = document.createElement("p");
  greeting.textContent = "Best regards,";
  const identity = document.createElement("p");
  const brand = document.createElement("strong");
  brand.textContent = mailSignatureBrand;
  identity.append(signatureLogo(document), " ", brand, document.createElement("br"), mailSignatureDescriptor);

  const contacts = document.createElement("p");
  for (const { label, links } of mailSignatureContacts) {
    if (contacts.hasChildNodes()) contacts.append(document.createElement("br"));
    contacts.append(`${label}: `);
    links.forEach(({ href, text }, index) => {
      if (index > 0) contacts.append(" · ");
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.textContent = text;
      contacts.append(anchor);
    });
  }
  signature.append(greeting, identity, contacts);
  return signature;
}

type Source = "draft" | "paste" | "editor";

// Only fresh allowlisted nodes enter the document. A detached template keeps resource URLs inert during parsing.
function rebuild(source: Node, target: Node, mode: Source, depth = 0) {
  const owner = target.ownerDocument!;
  if (source.nodeType === Node.TEXT_NODE) {
    target.appendChild(owner.createTextNode(source.textContent || ""));
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE) return;
  const el = source as Element;
  const tag = el.tagName.toLowerCase();
  if (discard.has(tag) || el.namespaceURI !== "http://www.w3.org/1999/xhtml") return;
  if (tag === "img") {
    const isSignature = mode === "editor" ? el.getAttribute("data-mail-signature-logo") === mailSignatureMarker
      : mode === "draft" && el.getAttribute("src") === signatureLogoSource;
    if (isSignature) {
      target.appendChild(signatureLogo(owner, mode === "editor"));
      return;
    }
    const id = mode === "editor" ? el.getAttribute("data-inline-id") : mode === "draft" ? inlineCid.exec(el.getAttribute("src") || "")?.[1] : null;
    if (id && inlineId.test(id)) {
      const image = editorImage(id, el.getAttribute("alt") || "Inline image", owner);
      if (mode === "editor") {
        image.removeAttribute("data-inline-id");
        image.removeAttribute("draggable");
        image.setAttribute("src", `cid:${id}@guoyao.inline`);
      }
      target.appendChild(image);
    } else if (el.getAttribute("alt")) target.appendChild(owner.createTextNode(el.getAttribute("alt")!));
    return;
  }
  if (depth > 80) return;
  let parent = target;
  const normalized = tag === "b" ? "strong" : tag === "i" ? "em" : tag;
  if (allowed.has(normalized)) {
    const element = owner.createElement(normalized);
    if (mode !== "paste" && normalized === "div" && el.getAttribute("data-mail-signature") === mailSignatureMarker) {
      element.dataset.mailSignature = mailSignatureMarker;
    }
    parent = target.appendChild(element);
  } else if (tag === "a") {
    const href = linkUrl(el.getAttribute("href") || "");
    if (href) {
      const anchor = owner.createElement("a");
      anchor.href = href;
      parent = target.appendChild(anchor);
    }
  } else if (tag === "span") {
    // Office and browser editors often encode these three semantic formats in spans.
    const style = (el as HTMLElement).style;
    if (/^(bold|[6-9]00)$/.test(style.fontWeight)) parent = parent.appendChild(owner.createElement("strong"));
    if (style.fontStyle === "italic") parent = parent.appendChild(owner.createElement("em"));
    if (style.textDecorationLine.split(/\s+/).includes("underline")) parent = parent.appendChild(owner.createElement("u"));
  }
  for (const child of el.childNodes) rebuild(child, parent, mode, depth + 1);
}

export function safeContent(html: string, mode: "draft" | "paste") {
  const inert = document.implementation.createHTMLDocument("");
  const template = inert.createElement("template");
  template.innerHTML = html;
  const result = document.createDocumentFragment();
  for (const node of template.content.childNodes) rebuild(node, result, mode);
  return result;
}

export function plainContent(text: string) {
  const result = document.createDocumentFragment();
  text.replace(/\r\n?/g, "\n").split("\n").forEach((line, index) => {
    if (index) result.append(document.createElement("br"));
    if (line) result.append(document.createTextNode(line));
  });
  return result;
}

function textOf(node: Node, ordinal?: number): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
  const element = node as Element;
  const tag = element.tagName;
  if (tag === "BR") return "\n";
  if (tag === "IMG") return element.getAttribute("src") === signatureLogoSource ? "" : `[Image: ${element.getAttribute("alt") || "Inline image"}]`;
  let text = "";
  let itemNumber = 0;
  for (const child of element.childNodes) {
    const childTag = (child as Element).tagName;
    if (["P", "DIV", "UL", "OL", "BLOCKQUOTE", "LI"].includes(childTag) && text && !text.endsWith("\n")) text += "\n";
    text += textOf(child, tag === "OL" && childTag === "LI" ? ++itemNumber : undefined);
  }
  if (tag === "A") {
    const url = element.getAttribute("href");
    return url && text !== url ? `${text} <${url}>` : text;
  }
  if (tag === "LI") {
    const prefix = ordinal === undefined ? "• " : `${ordinal}. `;
    return prefix + text + "\n";
  }
  return tag === "P" || tag === "DIV" || tag === "BLOCKQUOTE" ? text + "\n" : text;
}

export function readContent(editor: HTMLElement): RichEditorValue {
  // Inert nodes avoid loading even a cid: source during serialization.
  const template = document.createElement("template");
  for (const node of editor.childNodes) rebuild(node, template.content, "editor");
  const text = textOf(template.content).replace(/\u00a0/g, " ").replace(/\n+$/, "");
  const ids = Array.from(template.content.querySelectorAll("img")).flatMap((img) => {
    const id = inlineCid.exec(img.getAttribute("src") || "")?.[1];
    return id ? [id] : [];
  });
  return { html: text.trim() || ids.length ? template.innerHTML : "", text, inlineIds: [...new Set(ids)] };
}
