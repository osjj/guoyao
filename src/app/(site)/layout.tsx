import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { InquiryProvider } from "@/components/site/inquiry-contact";
import { GoogleAnalytics } from "@/components/site/google-analytics";
import { SiteStructuredData } from "@/components/site/site-structured-data";
import { atelierDisplay, atelierSerif } from "@/components/site/atelier-fonts";
import { SiteDocument } from "@/app/site-document";
import { LocaleProvider } from "@/components/site/locale-provider";
import { commonText } from "@/i18n/common";
import { resolveLocale } from "@/i18n/routing";

export { metadata, viewport } from "@/app/site-document";

export default async function SiteLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale?: string }>;
}) {
  const locale = resolveLocale((await params).locale);
  return (
    <SiteDocument locale={locale}>
      <LocaleProvider locale={locale}>
        <InquiryProvider>
          <div className={`metal-site ${atelierDisplay.variable} ${atelierSerif.variable}`}>
            <a className="metal-skip-link" href="#main-content">{commonText(locale, "Skip to content")}</a>
            <SiteStructuredData />
            <SiteHeader />
            <main id="main-content" className="metal-main" tabIndex={-1}>{children}</main>
            <SiteFooter />
            <GoogleAnalytics />
          </div>
        </InquiryProvider>
      </LocaleProvider>
    </SiteDocument>
  );
}
