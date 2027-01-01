"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { isTrackableAnalyticsLocation } from "@/lib/analytics-guard";

// This dedicated Guoyao tag sends data only to its GA4 stream, G-0WRGEBX2MG.
const googleTagId = "GT-T5N2FB37";
const emptySubscribe = () => () => {};

export function GoogleAnalytics() {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Keep development, local production QA (127.0.0.1/localhost), preview hosts
  // and /admin visits out of the production GA4 property.
  if (
    process.env.NODE_ENV !== "production" ||
    !isClient ||
    !isTrackableAnalyticsLocation({ hostname: window.location.hostname, pathname })
  ) {
    return null;
  }

  // GA4 enhanced measurement handles client-side navigation. Do not also
  // send manual page_view events, which would count those visits twice.
  return (
    <>
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          (function () {
            var host = window.location.hostname.toLowerCase();
            var path = window.location.pathname.toLowerCase();
            if (host !== 'www.guoyaometal.com' && host !== 'guoyaometal.com') return;
            if (path === '/admin' || path.indexOf('/admin/') === 0) return;
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            gtag('js', new Date());
            gtag('config', '${googleTagId}');
          })();
        `}
      </Script>
      <Script
        id="google-analytics-script"
        src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`}
        strategy="afterInteractive"
      />
    </>
  );
}
