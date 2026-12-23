"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { localizedPath, type Locale } from "@/i18n/routing";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function SiteLink({ href, ...props }: ComponentProps<typeof Link>) {
  const locale = useLocale();
  const url = typeof href === "string" ? localizedPath(locale, href) : href;
  return <Link {...props} href={url} />;
}
