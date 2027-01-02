import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import KontaktContent from '@/components/KontaktContent';
import { isValidLocale, localizePath, SITE_URL } from '@/i18n/routing';
import { buildBreadcrumbJsonLd, buildPageMetadata, safeJsonLdStringify } from '@/utils/seo';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = isValidLocale(lang) ? lang : 'no';
  const isEn = locale === 'en';

  return buildPageMetadata({
    locale,
    basePath: '/kontakt',
    title: isEn
      ? 'Contact Architect in Bergen — Book a Consultation | Studio Tenev'
      : 'Kontakt Arkitekt i Bergen — Befaring & Uforpliktende Prat | Studio Tenev',
    description: isEn
      ? 'Get in touch with Studio Tenev in central Bergen (Strandgaten 86) for a consultation or site visit regarding private houses, cabins, extensions, renovations, or cultural buildings.'
      : 'Ta kontakt med Studio Tenev i Bergen sentrum (Strandgaten 86) for en uforpliktende prat eller befaring. Nybygg, enebolig, hytte, tilbygg, rehabilitering og byggesøknad.',
  });
}

export default async function KontaktPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const pagePath = localizePath('/kontakt', lang);

  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        url: `${SITE_URL}${pagePath}`,
        name: isEn ? 'Contact Studio Tenev' : 'Kontakt Studio Tenev',
        mainEntity: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      buildBreadcrumbJsonLd(lang, [
        { name: isEn ? 'Contact' : 'Kontakt', path: pagePath },
      ]),
    ],
  };

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(contactJsonLd) }}
      />
      <KontaktContent />
    </Layout>
  );
}
