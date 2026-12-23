"use client";

import { PageUnavailable } from "@/components/site/page-unavailable";

export default function SiteError({ retry }: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <PageUnavailable retry={retry} />;
}
