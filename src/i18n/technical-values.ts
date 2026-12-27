// Keep ranges, signs and units in reading order inside Arabic paragraphs.
// Match tags and entities first so attributes and link targets remain intact.
const technicalValue = /<[^>]*>|&(?:#\d+|#x[\da-f]+|amp|nbsp|quot);|(?:(?:ΔE|Ra|HV|R) *)?(?:(?:&[lg]t;|[±≤≥+−-]) *)?\d+(?:\.\d+)?(?: *[×–~:/-] *[+−-]?\d+(?:\.\d+)?)*(?: *(?:°C?|%|×|μm|mm(?:\/m)?|m²|m\/min|L\/min|kg|GU|Hz|W\/m|[WAVKm](?![a-zA-Z])))?/gu;

export function isolateTechnicalValues(html: string) {
  return html.replace(technicalValue, (match) => {
    if (match.startsWith("<") || match.endsWith(";") || /^\d+(?:\.\d+)?$/.test(match)) return match;
    return `<bdi dir="ltr">${match}</bdi>`;
  });
}
