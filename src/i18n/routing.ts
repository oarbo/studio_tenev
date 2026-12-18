import type { Metadata } from 'next';
import type { Locale } from './translations';

export const SUPPORTED_LOCALES = ['no', 'en'] as const;
export const DEFAULT_LOCALE: Locale = 'no';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://studiotenev.com';

export function isValidLocale(value: string): value is Locale {
  return value === 'no' || value === 'en';
}

export function getHtmlLang(locale: Locale): string {
  return locale === 'en' ? 'en-GB' : 'nb';
}

/**
 * Mapper en intern/norsk sti til riktig offentlig URL for valgt språk:
 * - Norsk:  /, /work, /work/slug, /studio, /tjenester, /kontakt, /news, /applications, /imprint-and-privacy-policy
 * - Engelsk: /en, /en/work, /en/work/slug, /en/studio, /en/services, /en/contact, /en/news, /en/applications, /en/imprint-and-privacy-policy
 */
export function localizePath(path: string, locale: Locale): string {
  if (!path || path.startsWith('http://') || path.startsWith('https://') || path.startsWith('mailto:') || path.startsWith('tel:')) {
    return path;
  }

  // Splitt ut query og hash
  const match = path.match(/^([^?#]*)(.*)$/);
  const rawPathname = match?.[1] || '/';
  const suffix = match?.[2] || '';

  // Fjern eventuelt eksisterende /en eller /no prefiks
  let normalized = rawPathname;
  if (normalized === '/en' || normalized === '/no') {
    normalized = '/';
  } else if (normalized.startsWith('/en/')) {
    normalized = normalized.slice(3);
  } else if (normalized.startsWith('/no/')) {
    normalized = normalized.slice(3);
  }

  // Normaliser lokaliserte ruteslugs tilbake til grunnform
  if (normalized === '/services') normalized = '/tjenester';
  if (normalized === '/contact') normalized = '/kontakt';

  if (locale === 'en') {
    if (normalized === '/') return `/en${suffix}`;
    if (normalized === '/tjenester') return `/en/services${suffix}`;
    if (normalized === '/kontakt') return `/en/contact${suffix}`;
    return `/en${normalized}${suffix}`;
  }

  // Norsk (rot uten prefiks)
  return `${normalized || '/'}${suffix}`;
}

/**
 * Bygger målsti når brukeren bytter språk fra nåværende pathname.
 */
export function switchLocalePath(pathname: string, targetLocale: Locale, search?: string): string {
  const base = localizePath(pathname || '/', targetLocale);
  if (!search) return base;
  const params = new URLSearchParams(search);
  params.delete('lang');
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

/**
 * Returnerer komplett canonical + hreflang-alternativer for Next.js Metadata.
 */
export function buildLanguageAlternates(
  basePath: string,
  locale: Locale
): NonNullable<Metadata['alternates']> {
  const noUrl = localizePath(basePath, 'no');
  const enUrl = localizePath(basePath, 'en');

  return {
    canonical: locale === 'en' ? enUrl : noUrl,
    languages: {
      'nb-NO': noUrl,
      en: enUrl,
      'x-default': enUrl,
    },
  };
}
