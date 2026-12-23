import { notFound } from "next/navigation";
import SiteLayout from "@/app/(site)/layout";
import { isTranslatedLocale, translatedLocales } from "@/i18n/routing";

export { metadata, viewport } from "@/app/site-document";

export const dynamicParams = false;

export function generateStaticParams() {
  return translatedLocales.map((locale) => ({ locale }));
}

export default async function LocalizedLayout(props: LayoutProps<"/[locale]">) {
  if (!isTranslatedLocale((await props.params).locale)) notFound();
  return <SiteLayout {...props} />;
}
