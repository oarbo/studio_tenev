import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import '../../globals.css';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { WorkCategoryProvider } from '@/context/WorkCategoryContext';
import {
  SUPPORTED_LOCALES,
  SITE_URL,
  isValidLocale,
  getHtmlLang,
  buildLanguageAlternates,
} from '@/i18n/routing';
import { getSiteSettings, isPreviewSite } from '@/sanity/client';
import { withSanityImageParams } from '@/utils/sanityImage';
import { safeJsonLdStringify } from '@/utils/seo';

export const revalidate = 3600;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = isValidLocale(lang) ? lang : 'no';
  const isEn = locale === 'en';
  const settings = await getSiteSettings();

  const ogImageUrl = settings?.defaultOgImage
    ? withSanityImageParams(settings.defaultOgImage, {
        w: 1200,
        h: 630,
        fit: 'crop',
        auto: 'format',
        q: 85,
      })
    : undefined;
  const ogImages = ogImageUrl
    ? [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt:
            settings?.defaultOgImageAlt ||
            (isEn
              ? 'Studio Tenev — Architecture Studio in Bergen, Norway'
              : 'Studio Tenev — Arkitektkontor i Bergen'),
        },
      ]
    : undefined;

  const title = isEn
    ? 'Studio Tenev — Architecture Studio in Bergen, Norway'
    : 'Studio Tenev — Arkitekt i Bergen | Sivilarkitekt MNAL';

  const description = isEn
    ? 'Studio Tenev is a Norwegian architecture studio in Bergen founded by architect MNAL Daniel Tenev. Bespoke houses, Nordic cabins, adaptive reuse, interiors, and cultural buildings.'
    : 'Studio Tenev er et arkitektkontor i Bergen sentrum ledet av sivilarkitekt MNAL Daniel Tenev. Enebolig, hytte, tilbygg, rehabilitering, transformasjon, byggesøknad og kulturbygg.';

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: '%s',
    },
    description,
    authors: [{ name: 'Daniel Tenev', url: SITE_URL }],
    creator: 'Studio Tenev',
    robots: isPreviewSite
      ? {
          index: false,
          follow: false,
          googleBot: {
            index: false,
            follow: false,
          },
        }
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
    alternates: buildLanguageAlternates('/', locale),
    formatDetection: {
      telephone: false,
      email: false,
    },
    openGraph: {
      type: 'website',
      locale: isEn ? 'en_GB' : 'nb_NO',
      alternateLocale: isEn ? ['nb_NO'] : ['en_GB'],
      url: isEn ? `${SITE_URL}/en` : SITE_URL,
      siteName: 'Studio Tenev',
      title,
      description,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImageUrl ? [ogImageUrl] : undefined,
    },
  };
}

export default async function SiteRootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}>) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const settings = await getSiteSettings();

  const basePlaces = isEn
    ? ['Bergen', 'Vestland', 'Oslo', 'Geilo', 'Tjøme', 'Stavanger', 'Norway', 'Scandinavia', 'Europe']
    : ['Bergen', 'Vestland', 'Oslo', 'Geilo', 'Tjøme', 'Stavanger', 'Norge', 'Skandinavia'];
  const dynamicLocations: string[] = Array.isArray(settings?.projectLocations)
    ? settings.projectLocations
    : [];
  const dynamicCountries: string[] = Array.isArray(settings?.projectCountries)
    ? settings.projectCountries
    : [];
  const allAreaNames = Array.from(
    new Set(
      [...basePlaces, ...dynamicLocations, ...dynamicCountries]
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean)
    )
  );

  const baseKnowsAbout = isEn
    ? [
        'Architecture',
        'Contemporary Norwegian Architecture',
        'Residential Architecture & Bespoke Houses',
        'Nordic Timber Cabins & Holiday Homes',
        'Adaptive Reuse & Architectural Transformation',
        'Interior Architecture',
        'Planning Applications & Building Permits in Norway',
        'Cultural & Public Architecture',
      ]
    : [
        'Arkitektur',
        'Boligarkitektur og enebolig',
        'Hytte og fritidsbolig',
        'Tilbygg, påbygg og ombygging',
        'Rehabilitering, transformasjon og gjenbruk',
        'Interiørarkitektur',
        'Byggesøknad og ansvarlig søker',
        'Mulighetsstudier og regulering',
        '3D-visualisering',
        'Næringsbygg, kontorbygg og offentlige kulturbygg',
      ];
  const dynamicTypes: string[] = Array.isArray(settings?.projectTypes) ? settings.projectTypes : [];
  const dynamicUses: string[] = Array.isArray(settings?.projectUses) ? settings.projectUses : [];
  const allKnowsAbout = Array.from(
    new Set(
      [...baseKnowsAbout, ...dynamicTypes, ...dynamicUses]
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean)
    )
  );

  const rawTeamNames: string[] =
    Array.isArray(settings?.teamItems) && settings.teamItems.length > 0
      ? settings.teamItems
      : Array.isArray(settings?.teamMembers)
      ? settings.teamMembers
      : [];
  const uniqueEmployees = Array.from(
    new Set(
      rawTeamNames
        .map((n) => (typeof n === 'string' ? n.split(',')[0].split('—')[0].split('–')[0].trim() : ''))
        .filter(Boolean)
    )
  );

  const addrLines =
    typeof settings?.address === 'string'
      ? settings.address
          .split('\n')
          .map((l: string) => l.trim())
          .filter(Boolean)
      : [];
  const streetAddress = addrLines[0] || 'Strandgaten 86';
  const postalMatch = addrLines[1]?.match(/^(\d{4})\s+(.+)$/);
  const postalCode = postalMatch?.[1] || '5004';
  const addressLocality = postalMatch?.[2]?.trim() || 'Bergen';
  const orgImageUrl = settings?.defaultOgImage
    ? withSanityImageParams(settings.defaultOgImage, {
        w: 1200,
        h: 630,
        fit: 'crop',
        auto: 'format',
      })
    : undefined;

  // Gyldig Schema.org @graph (LocalBusiness + Organization med additionalType + WebSite)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['LocalBusiness', 'Organization'],
        '@id': `${SITE_URL}/#organization`,
        additionalType: [
          'https://en.wikipedia.org/wiki/Architectural_firm',
          'https://www.wikidata.org/wiki/Q4387609',
        ],
        name: settings?.studioName || 'Studio Tenev',
        alternateName: isEn
          ? 'Studio Tenev Architects Bergen'
          : 'Studio Tenev Arkitekt Bergen',
        url: SITE_URL,
        image: orgImageUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/nal_liggende_rgb_pos.png`,
        },
        description: isEn
          ? 'Studio Tenev is a Norwegian architecture studio founded in 2024 by architect MNAL Daniel Tenev in Bergen, Norway. The practice works across Norway and Europe on private houses, timber cabins, adaptive reuse, interior architecture, commercial workplaces, and cultural buildings.'
          : 'Studio Tenev er et arkitektkontor i Bergen sentrum, etablert i 2024 av sivilarkitekt MNAL Daniel Tenev. Kontoret arbeider med nybygg, eneboliger, fritidsboliger, tilbygg, transformasjon, rehabilitering, byggesøknad, interiørarkitektur samt nærings- og kulturbygg.',
        foundingDate: '2024',
        taxID: settings?.orgNumber || '932 534 134 MVA',
        priceRange: '$$$',
        founder: {
          '@type': 'Person',
          name: 'Daniel Tenev',
          jobTitle: isEn
            ? 'Architect MNAL / Founder & Managing Director'
            : 'Sivilarkitekt MNAL / Daglig leder',
          alumniOf: [
            {
              '@type': 'CollegeOrUniversity',
              name: isEn
                ? 'The Oslo School of Architecture and Design (AHO)'
                : 'Arkitektur- og designhøgskolen i Oslo (AHO)',
            },
            {
              '@type': 'CollegeOrUniversity',
              name: isEn
                ? 'The Royal Danish Academy in Copenhagen'
                : 'Det Kongelige Akademi i København',
            },
          ],
        },
        employee:
          uniqueEmployees.length > 0
            ? uniqueEmployees.map((name) => ({
                '@type': 'Person',
                name,
              }))
            : undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress,
          postalCode,
          addressLocality,
          addressRegion: 'Vestland',
          addressCountry: 'NO',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 60.3948,
          longitude: 5.3189,
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '09:00',
            closes: '17:00',
          },
        ],
        email: settings?.contactEmail || 'hello@studiotenev.com',
        telephone: settings?.contactPhone || '+47 950 40 910',
        availableLanguage: ['nb-NO', 'en-GB'],
        areaServed: allAreaNames.map((name) => ({
          '@type': 'Place',
          name,
        })),
        knowsAbout: allKnowsAbout,
        award: [
          'Architizer Vision Awards',
          'NAL Wildcard (Norske arkitekters landsforbund)',
        ],
        memberOf: {
          '@type': 'Organization',
          name: isEn
            ? 'National Association of Norwegian Architects (NAL)'
            : 'Norske arkitekters landsforbund',
          alternateName: 'NAL',
        },
        sameAs: Array.from(
          new Set(
            [
              settings?.instagram || 'https://www.instagram.com/studiotenev',
              settings?.linkedin || 'https://no.linkedin.com/company/studio-tenev',
            ].filter((url): url is string => Boolean(url && url.trim()))
          )
        ),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Studio Tenev',
        inLanguage: isEn ? 'en-GB' : 'nb-NO',
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
    ],
  };

  return (
    <html lang={getHtmlLang(lang)} className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://p.typekit.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://use.typekit.net/qvj5iro.css" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
        />
      </head>
      <body className="font-sans text-base antialiased bg-white text-black min-h-full flex flex-col">
        <LanguageProvider
          initialLocale={lang}
          customTagTranslations={settings?.tagTranslations}
        >
          <WorkCategoryProvider>
            {children}
          </WorkCategoryProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
