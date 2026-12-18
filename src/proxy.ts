import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { switchLocalePath } from './i18n/routing';

/**
 * Next.js 16 Proxy for ren tospråklig URL-struktur (SEO + hreflang):
 * - Norsk lever på rot-URL-er (/, /work, /tjenester, /kontakt, ...) og omskrives internt til /no/...
 * - Engelsk lever på /en/... (/en, /en/work, /en/services, /en/contact, ...)
 * - Legacy ?lang=en / ?lang=no og /no/... omdirigeres permanent (308) til kanonisk URL.
 * - Ingen automatisk Accept-Language-redirect, slik at søkemotorer kan indeksere begge språk fritt.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. Legacy ?lang=en / ?lang=no -> permanent redirect til kanonisk URL uten ?lang
  const queryLang = searchParams.get('lang');
  if (queryLang === 'en' || queryLang === 'no') {
    const cleanParams = new URLSearchParams(searchParams);
    cleanParams.delete('lang');
    const targetPath = switchLocalePath(pathname, queryLang, cleanParams.toString());
    return NextResponse.redirect(new URL(targetPath, request.url), 308);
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

  // 6. Alle norske rot-URL-er omskrives internt til /no/... uten å endre synlig URL i nettleseren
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
