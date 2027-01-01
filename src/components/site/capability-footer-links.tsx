"use client";

import { SiteLink as Link, useLocale } from "./locale-provider";
import { commonText } from "@/i18n/common";
import { CAPABILITIES_PATH, CAPABILITY_LINKS } from "@/data/capabilities";
import { SAMPLES_PATH } from "@/data/commercial-paths";

export function CapabilityFooterLinks({ className }: { className: string }) {
  const locale = useLocale();
  return (
    <nav className={className} aria-label={commonText(locale, "Fabrication capabilities")}>
      <Link href={CAPABILITIES_PATH}>{commonText(locale, "Capabilities")}</Link>
      {CAPABILITY_LINKS.map(({ href, label }) => (
        <Link key={href} href={href}>{commonText(locale, label)}</Link>
      ))}
      <Link href={SAMPLES_PATH}>{commonText(locale, "Finish samples")}</Link>
    </nav>
  );
}
