const PRODUCTION_ANALYTICS_HOSTS = new Set(["www.guoyaometal.com", "guoyaometal.com"]);
const EXCLUDED_ANALYTICS_PATH_PREFIXES = ["/admin", "/api", "/healthz"];

export type AnalyticsLocation = {
  hostname?: string | null;
  pathname?: string | null;
};

/**
 * Only allow GA4 tracking on the live production domain and public storefront
 * routes. This blocks local production builds (e.g. 127.0.0.1:3219, localhost),
 * preview hosts, and /admin backoffice visits from polluting GA4 metrics.
 */
export function isTrackableAnalyticsLocation(location?: AnalyticsLocation | null): boolean {
  if (!location) return false;
  const hostname = (location.hostname ?? "").trim().toLowerCase();
  if (!PRODUCTION_ANALYTICS_HOSTS.has(hostname)) return false;

  const pathname = ((location.pathname ?? "/").trim() || "/").toLowerCase();
  return !EXCLUDED_ANALYTICS_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
