import { DEFAULT_SITE_URL, SALES_EMAIL, SALES_WHATSAPP_CONTACTS, SITE_NAME } from "../site-identity";

export const mailSignatureMarker = "guoyao-signature-v1";
export const mailSignatureLogoCid = `${mailSignatureMarker}@guoyaometal.com`;
export const mailSignatureLogoPath = `/brand/${mailSignatureMarker}.png`;
export const mailSignatureLogoAlt = "Guoyao Metal";
export const mailSignatureLogoWidth = 48;
export const mailSignatureLogoHeight = 60;

export const mailSignatureBrand = SITE_NAME;
export const mailSignatureDescriptor = "Architectural Metalworks";
export const mailSignatureContacts = [
  { label: "Email", links: [{ text: SALES_EMAIL, href: `mailto:${SALES_EMAIL}` }] },
  { label: "WhatsApp", links: SALES_WHATSAPP_CONTACTS.map(({ phone, href }) => ({ text: phone, href })) },
  { label: "Website", links: [{ text: new URL(DEFAULT_SITE_URL).hostname, href: DEFAULT_SITE_URL }] },
] as const;
