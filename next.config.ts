import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The admin, English storefront and localized storefront have separate root layouts.
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  compress: true,
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    // The old related-reading list serialized these URLs with a numeric key suffix.
    // Only redirect observed combinations. Real slugs can also end in numbers.
    const relatedLinkSuffixes: Record<string, number[]> = {
      "/blog/luxury-metalwork-requirements-designers-owners": [1, 3],
      "/blog/metalwork-assembly-fit-out-process-and-quality-control": [2, 3],
      "/blog/metalwork-raw-material-screening-process-and-quality-control": [2],
      "/blog/metalwork-welding-process-and-quality-control": [1, 2],
      "/case-studies/backlit-fluted-metal-boutique-facade": [0],
      "/case-studies/curved-fluted-escalator-atrium-cladding": [0],
      "/case-studies/elliptical-curved-metal-entrance-pavilion": [0],
      "/case-studies/helical-metal-feature-staircase": [1],
      "/case-studies/murray-road-column-cladding": [0, 1],
    };
    const redirects = [
      ...Object.entries(relatedLinkSuffixes).flatMap(([destination, suffixes]) =>
        suffixes.map((suffix) => ({ source: `${destination}-${suffix}`, destination, permanent: true })),
      ),
      {
        source: "/case-studies/tiffany-boutique-backlit-facade",
        destination: "/case-studies/backlit-fluted-metal-boutique-facade",
        permanent: true,
      },
      {
        source: "/case-studies/lancome-boutique-entrance-pavilion",
        destination: "/case-studies/elliptical-curved-metal-entrance-pavilion",
        permanent: true,
      },
      {
        source: "/case-studies/fluted-escalator-cladding-uk-office-tower",
        destination: "/case-studies/curved-fluted-escalator-atrium-cladding",
        permanent: true,
      },
      {
        source: "/case-studies/victorias-secret-flagship-helical-staircase",
        destination: "/case-studies/helical-metal-feature-staircase",
        permanent: true,
      },
      {
        source: "/case-studies/sephora-luxury-retail-fit-out",
        destination: "/case-studies",
        permanent: true,
      },
      {
        source: "/case-studies/cartier-backlit-gold-facade",
        destination: "/case-studies/backlit-fluted-metal-boutique-facade",
        permanent: true,
      },
      {
        source: "/case-studies/four-seasons-hotel-lobby-metalwork",
        destination: "/case-studies/luxury-hotel-lobby-brass-vitrines-ffe",
        permanent: true,
      },
      {
        source: "/case-studies/piaget-boutique-entrance-portal",
        destination: "/case-studies/elliptical-curved-metal-entrance-pavilion",
        permanent: true,
      },
      {
        source: "/blog/metalwork-surface-finishing-process-and-quality-control",
        destination: "/blog/architectural-metal-finishes-brushed-mirror-hammered-pvd-guide",
        permanent: true,
      },
      {
        source: "/blog/metalwork-polishing-brushing-process-and-quality-control",
        destination: "/blog/architectural-metal-finishes-brushed-mirror-hammered-pvd-guide",
        permanent: true,
      },
    ];
    return redirects.flatMap((redirect) => [redirect, {
      ...redirect,
      source: `/:locale(fr|es|ar|pt)${redirect.source}`,
      destination: `/:locale${redirect.destination}`,
    }]);
  },
  async headers() {
    return ["/admin/:path*", "/api/:path*", "/healthz"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "media.guoyaometal.com",
        port: "",
        pathname: "/**",
        search: "",
      },
      {
        protocol: "https",
        hostname: "media.glarivoglass.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
