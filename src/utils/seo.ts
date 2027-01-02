import type { Metadata } from 'next';
import { SITE_URL, buildLanguageAlternates, localizePath } from '@/i18n/routing';
import type { Locale } from '@/i18n/translations';
import { getSiteSettings } from '@/sanity/client';
import { withSanityImageParams } from '@/utils/sanityImage';

export interface OgImageInput {
  url?: string;
  alt?: string;
}

export async function resolveOgImage(
  custom?: OgImageInput,
  fallbackAlt?: string
): Promise<{ url: string; width: number; height: number; alt: string } | undefined> {
  let url = custom?.url;
  let alt = custom?.alt;

  if (!url) {
    const settings = await getSiteSettings();
    url = settings?.defaultOgImage;
    alt = alt || settings?.defaultOgImageAlt;
  }

  if (!url) return undefined;

  const optimizedUrl = url.includes('cdn.sanity.io')
    ? withSanityImageParams(url, { w: 1200, h: 630, fit: 'crop', auto: 'format', q: 85 })
    : url;

  return {
    url: optimizedUrl,
    width: 1200,
    height: 630,
    alt: alt || fallbackAlt || 'Studio Tenev',
  };
}

export async function buildPageMetadata({
  locale,
  basePath,
  title,
  description,
  ogType = 'website',
  ogImage,
  noIndex = false,
}: {
  locale: Locale;
  basePath: string;
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  ogImage?: OgImageInput;
  noIndex?: boolean;
}): Promise<Metadata> {
  const isEn = locale === 'en';
  const resolvedImage = await resolveOgImage(ogImage, title);
  const canonicalPath = localizePath(basePath, locale);

  return {
    title,
    description,
    alternates: buildLanguageAlternates(basePath, locale),
    robots: noIndex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      siteName: 'Studio Tenev',
      locale: isEn ? 'en_GB' : 'nb_NO',
      alternateLocale: isEn ? ['nb_NO'] : ['en_GB'],
      type: ogType,
      images: resolvedImage ? [resolvedImage] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: resolvedImage ? [resolvedImage.url] : undefined,
    },
  };
}

export function buildBreadcrumbJsonLd(
  locale: Locale,
  items: Array<{ name: string; path: string }>
) {
  const rootItem = {
    name: 'Studio Tenev',
    path: localizePath('/', locale),
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [rootItem, ...items].map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path === '/' ? '' : item.path}`,
    })),
  };
}

/**
 * Serialiserer JSON-LD trygt for innsetting i <script type="application/ld+json">,
 * slik at `<` (f.eks. `</script>`) aldri kan bryte ut av script-taggen.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
