import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/prosjekter',
        destination: '/work',
        permanent: true,
      },
      {
        source: '/prosjekter/:slug',
        destination: '/work/:slug',
        permanent: true,
      },
      {
        source: '/projects',
        destination: '/work',
        permanent: true,
      },
      {
        source: '/projects/:slug',
        destination: '/work/:slug',
        permanent: true,
      },
      {
        source: '/en/projects',
        destination: '/en/work',
        permanent: true,
      },
      {
        source: '/en/projects/:slug',
        destination: '/en/work/:slug',
        permanent: true,
      },
      {
        source: '/about',
        destination: '/studio',
        permanent: true,
      },
      {
        source: '/en/about',
        destination: '/en/studio',
        permanent: true,
      },
      {
        source: '/om',
        destination: '/studio',
        permanent: true,
      },
      {
        source: '/om-oss',
        destination: '/studio',
        permanent: true,
      },
      {
        source: '/services',
        destination: '/en/services',
        permanent: true,
      },
      {
        source: '/contact',
        destination: '/en/contact',
        permanent: true,
      },
      {
        source: '/nyheter',
        destination: '/news',
        permanent: true,
      },
      {
        source: '/imprint',
        destination: '/imprint-and-privacy-policy',
        permanent: true,
      },
      {
        source: '/en/imprint',
        destination: '/en/imprint-and-privacy-policy',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
