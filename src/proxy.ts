import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { localizePath, switchLocalePath } from './i18n/routing';

const BOT_USER_AGENT_RE =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|facebot|whatsapp|telegrambot|slackbot|discordbot|linkedinbot|twitterbot|applebot|bingpreview|embedly|quora link preview|pinterest|vkshare|w3c_validator|lighthouse|pagespeed|chrome-lighthouse|headlesschrome|google-inspectiontool|adsbot|apis-google|feedfetcher/i;

function isBotUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return BOT_USER_AGENT_RE.test(userAgent);
}

/**
 * Sjekker om brukerens foretrukne systemspråk (høyeste q-verdi i Accept-Language)
 * er norsk (nb, nn eller no). Returnerer null dersom headeren mangler eller ikke
 * inneholder gyldige språkkoder.
 */
function prefersNorwegian(acceptLanguage: string | null): boolean | null {
  if (!acceptLanguage) return null;

  const parsed: Array<{ primary: string; q: number; index: number }> = [];
  const parts = acceptLanguage.split(',');

  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i]?.trim();
    if (!raw) continue;

    const [tagPart, ...paramParts] = raw.split(';');
    const tag = tagPart?.trim().toLowerCase();
    if (!tag || tag === '*') continue;

    let q = 1;
    for (const param of paramParts) {
      const [k, v] = param.split('=');
      if (k?.trim().toLowerCase() === 'q' && v !== undefined) {
        const num = Number.parseFloat(v.trim());
        if (!Number.isNaN(num)) q = num;
      }
    }

    if (q <= 0) continue;
    const primary = tag.split(/[-_]/)[0];
    if (primary) {
      parsed.push({ primary, q, index: i });
    }
  }

  if (parsed.length === 0) return null;

  parsed.sort((a, b) => b.q - a.q || a.index - b.index);
  const topPrimary = parsed[0].primary;
  return topPrimary === 'nb' || topPrimary === 'nn' || topPrimary === 'no';
}

/**
 * Next.js 16 Proxy for ren tospråklig URL-struktur (SEO + hreflang):
 * - Norsk lever på rot-URL-er (/, /work, /tjenester, /kontakt, ...) og omskrives internt til /no/...
 * - Engelsk lever på /en/... (/en, /en/work, /en/services, /en/contact, ...)
 * - Legacy ?lang=en / ?lang=no og /no/... omdirigeres permanent (308) til kanonisk URL.
 * - Førstegangsbesøkende uten NEXT_LOCALE-cookie og med ikke-norsk systemspråk (f.eks. dansk,
 *   spansk, engelsk) sendes til engelsk (/en/...) med 302. Søkemotorboter omdirigeres aldri.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. Legacy ?lang=en / ?lang=no -> permanent redirect til kanonisk URL uten ?lang
  const queryLang = searchParams.get('lang');
  if (queryLang === 'en' || queryLang === 'no') {
    const cleanParams = new URLSearchParams(searchParams);
    cleanParams.delete('lang');
    const targetPath = switchLocalePath(pathname, queryLang, cleanParams.toString());
    const response = NextResponse.redirect(new URL(targetPath, request.url), 308);
    if (queryLang === 'no') {
      response.cookies.set('NEXT_LOCALE', 'no', {
        path: '/',
        maxAge: 31536000,
        sameSite: 'lax',
      });
    }
    return response;
  }

  // 2. Unngå duplikatindeksering av internt /no-prefiks -> 308 til rot
  if (pathname === '/no' || pathname.startsWith('/no/')) {
    const stripped = pathname === '/no' ? '/' : pathname.slice(3);
    const url = request.nextUrl.clone();
    url.pathname = stripped || '/';
    return NextResponse.redirect(url, 308);
  }

  // 3. Kanoniske engelske slugs for tjenester/kontakt
  if (pathname === '/en/tjenester') {
    const url = request.nextUrl.clone();
    url.pathname = '/en/services';
    return NextResponse.redirect(url, 308);
  }
  if (pathname === '/en/kontakt') {
    const url = request.nextUrl.clone();
    url.pathname = '/en/contact';
    return NextResponse.redirect(url, 308);
  }

  // 4. Intern omskriving av /en/services og /en/contact til delte page-komponenter
  if (pathname === '/en/services') {
    const url = request.nextUrl.clone();
    url.pathname = '/en/tjenester';
    return NextResponse.rewrite(url);
  }
  if (pathname === '/en/contact') {
    const url = request.nextUrl.clone();
    url.pathname = '/en/kontakt';
    return NextResponse.rewrite(url);
  }

  // 5. Øvrige engelske ruter (/en, /en/work, ...) går rett gjennom til (site)/[lang]
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return NextResponse.next();
  }

  // 6. Automatisk engelsk fallback for ikke-norsk systemspråk ved førstegangsbesøk
  //    (hopp over søkemotorboter, prefetch og brukere som allerede har valgt språk via cookie)
  const savedLocale = request.cookies.get('NEXT_LOCALE')?.value;
  const isPrefetch =
    request.headers.get('next-router-prefetch') !== null ||
    request.headers.get('purpose') === 'prefetch';

  if (
    request.method === 'GET' &&
    !isPrefetch &&
    savedLocale !== 'no' &&
    savedLocale !== 'en' &&
    !isBotUserAgent(request.headers.get('user-agent'))
  ) {
    const wantsNorwegian = prefersNorwegian(request.headers.get('accept-language'));
    if (wantsNorwegian === false) {
      const englishPath = localizePath(pathname, 'en');
      const targetUrl = new URL(`${englishPath}${request.nextUrl.search}`, request.url);
      const redirectResponse = NextResponse.redirect(targetUrl, 302);
      redirectResponse.headers.set('Cache-Control', 'private, no-store');
      redirectResponse.headers.set('Vary', 'Accept-Language, Cookie');
      return redirectResponse;
    }
  }

  // 7. Alle norske rot-URL-er omskrives internt til /no/... uten å endre synlig URL i nettleseren
  const url = request.nextUrl.clone();
  url.pathname = pathname === '/' ? '/no' : `/no${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    /*
     * Kjør kun på sidestier — hopp over API, Sanity Studio (/admin), Next internals,
     * metadata-filer og statiske filer i public/.
     */
    '/((?!api|admin|_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|css|js|map)$).*)',
  ],
};
