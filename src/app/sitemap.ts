import type { MetadataRoute } from 'next';
import { noCdnClient, getSitemapDataQuery } from '@/sanity/client';
import { SITE_URL, localizePath } from '@/i18n/routing';

export const revalidate = 3600;

interface SitemapDataPayload {
  siteUpdatedAt?: string;
  studioUpdatedAt?: string;
  latestNewsUpdatedAt?: string;
  latestProjectUpdatedAt?: string;
  projects?: Array<{
    slug?: string;
    _updatedAt?: string;
    images?: Array<string | null>;
  }>;
}

function toAbsoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`;
}

function buildBilingualEntries({
  basePath,
  lastModified,
  changeFrequency,
  priority,
  images,
}: {
  basePath: string;
  lastModified?: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
  images?: string[];
}): MetadataRoute.Sitemap {
  const noUrl = toAbsoluteUrl(localizePath(basePath, 'no'));
  const enUrl = toAbsoluteUrl(localizePath(basePath, 'en'));
  const alternates = {
    languages: {
      'nb-NO': noUrl,
      en: enUrl,
      'x-default': enUrl,
    },
  };
  const parsedDate = lastModified ? new Date(lastModified) : undefined;

  return [
    {
      url: noUrl,
      lastModified: parsedDate,
      changeFrequency,
      priority,
      alternates,
      images: images && images.length > 0 ? images : undefined,
    },
    {
      url: enUrl,
      lastModified: parsedDate,
      changeFrequency,
      priority,
      alternates,
      images: images && images.length > 0 ? images : undefined,
    },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await noCdnClient
    .fetch<SitemapDataPayload>(getSitemapDataQuery)
    .catch(() => null);

  const staticRoutes: MetadataRoute.Sitemap = [
    ...buildBilingualEntries({
      basePath: '/',
      lastModified: data?.siteUpdatedAt || data?.latestProjectUpdatedAt,
      changeFrequency: 'weekly',
      priority: 1.0,
    }),
    ...buildBilingualEntries({
      basePath: '/work',
      lastModified: data?.latestProjectUpdatedAt,
      changeFrequency: 'weekly',
      priority: 0.9,
    }),
    ...buildBilingualEntries({
      basePath: '/studio',
      lastModified: data?.studioUpdatedAt,
      changeFrequency: 'monthly',
      priority: 0.8,
    }),
    ...buildBilingualEntries({
      basePath: '/news',
      lastModified: data?.latestNewsUpdatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }),
    ...buildBilingualEntries({
      basePath: '/tjenester',
      lastModified: data?.studioUpdatedAt,
      changeFrequency: 'monthly',
      priority: 0.85,
    }),
    ...buildBilingualEntries({
      basePath: '/kontakt',
      lastModified: data?.studioUpdatedAt,
      changeFrequency: 'monthly',
      priority: 0.85,
    }),
    ...buildBilingualEntries({
      basePath: '/applications',
      lastModified: data?.studioUpdatedAt,
      changeFrequency: 'monthly',
      priority: 0.5,
    }),
    ...buildBilingualEntries({
      basePath: '/imprint-and-privacy-policy',
      lastModified: data?.studioUpdatedAt,
      changeFrequency: 'yearly',
      priority: 0.3,
    }),
  ];

  const projectRoutes: MetadataRoute.Sitemap = (data?.projects || [])
    .filter((p) => Boolean(p.slug))
    .flatMap((p) => {
      const uniqueImages = Array.from(
        new Set(
          (p.images || [])
            .filter((u): u is string => typeof u === 'string' && u.length > 0)
            .slice(0, 10)
            .map((u) => (u.includes('?') ? u.split('?')[0] : u))
            .map((u) => `${u}?w=1600`)
        )
      );

      return buildBilingualEntries({
        basePath: `/work/${p.slug}`,
        lastModified: p._updatedAt,
        changeFrequency: 'monthly',
        priority: 0.85,
        images: uniqueImages,
      });
    });

  return [...staticRoutes, ...projectRoutes];
}
