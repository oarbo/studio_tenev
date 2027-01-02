import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import TjenesterContent, { type ServicesPageData } from '@/components/TjenesterContent';
import { SERVICE_PHASES } from '@/data/servicePhases';
import { getServicesPageData } from '@/sanity/client';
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
    basePath: '/tjenester',
    title: isEn
      ? 'Architectural Services in Bergen & Norway — From Concept to Completion | Studio Tenev'
      : 'Arkitekttjenester i Bergen — Fra Skisseprosjekt og Byggesøknad til Ferdigstillelse | Studio Tenev',
    description: isEn
      ? 'Studio Tenev provides full-scope architectural services in Bergen and across Norway: site visits, feasibility studies, 3D visualisation, concept design, planning applications, detailed design, and site supervision.'
      : 'Studio Tenev tilbyr helhetlig arkitekturprosjektering i Bergen og hele Norge: befaring, 3D-visualisering, mulighetsstudier, skisseprosjekt, byggesøknad (ansvarlig søker), detaljprosjektering og byggeplassoppfølging.',
  });
}

export default async function TjenesterPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const pagePath = localizePath('/tjenester', lang);
  const servicesData = await getServicesPageData<ServicesPageData>();

  const catalogPhases =
    servicesData?.phases && servicesData.phases.length > 0
      ? servicesData.phases.map((p) => ({
          name: isEn ? p.titleEn || p.title || '' : p.title || '',
          description: (isEn ? p.descriptionEn || p.description || '' : p.description || '').split('\n\n')[0],
        }))
      : SERVICE_PHASES.map((phase) => ({
          name: isEn ? phase.titleEn : phase.title,
          description: (isEn ? phase.descriptionEn : phase.description).split('\n\n')[0],
        }));

  // Strukturert data som matcher synlige arkitekttjenester på siden 1-til-1 (ingen skjult FAQPage)
  const servicesJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': `${SITE_URL}${pagePath}#service`,
        name: isEn
          ? 'Architectural Design & Planning Services'
          : 'Arkitekttjenester og byggeprosjektering i Bergen og Norge',
        serviceType: isEn ? 'Architecture & Interior Architecture' : 'Arkitektur og interiørarkitektur',
        provider: {
          '@id': `${SITE_URL}/#organization`,
        },
        areaServed: isEn
          ? ['Bergen', 'Vestland', 'Norway', 'Scandinavia']
          : ['Bergen', 'Vestland', 'Norge'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: isEn ? 'Architectural Design Phases' : 'Arkitekturfaser',
          itemListElement: catalogPhases.map((phase) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: phase.name,
              description: phase.description,
            },
          })),
        },
      },
      buildBreadcrumbJsonLd(lang, [
        { name: isEn ? 'Services' : 'Tjenester', path: pagePath },
      ]),
    ],
  };

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(servicesJsonLd) }}
      />
      <TjenesterContent data={servicesData} />
    </Layout>
  );
}
