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
    parent = target.appendChild(owner.createElement(normalized));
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
  if (tag === "IMG") return `[Image: ${element.getAttribute("alt") || "Inline image"}]`;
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
  const ids = Array.from(template.content.querySelectorAll("img"), (img) => inlineCid.exec(img.getAttribute("src") || "")![1]);
  return { html: text.trim() || ids.length ? template.innerHTML : "", text, inlineIds: [...new Set(ids)] };
}
