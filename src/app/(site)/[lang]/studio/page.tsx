import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import { getStudioData, getSiteSettings } from '@/sanity/client';
import StudioContent from '@/components/StudioContent';
import { isValidLocale, localizePath } from '@/i18n/routing';
import { buildBreadcrumbJsonLd, buildPageMetadata, safeJsonLdStringify } from '@/utils/seo';

export const revalidate = 3600;

interface StudioSeoPayload {
  seo?: {
    title?: string;
    titleEn?: string;
    description?: string;
    descriptionEn?: string;
    ogImage?: string;
    ogImageAlt?: string;
    noIndex?: boolean;
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = isValidLocale(lang) ? lang : 'no';
  const isEn = locale === 'en';
  const studioData = await getStudioData<StudioSeoPayload>();

  const title = isEn
    ? studioData?.seo?.titleEn || 'Studio — Architecture Practice in Bergen | Studio Tenev'
    : studioData?.seo?.title || 'Studio — Arkitektkontor i Bergen sentrum | Studio Tenev';

  const description = isEn
    ? studioData?.seo?.descriptionEn ||
      'About Studio Tenev, an architecture studio in central Bergen founded by architect MNAL Daniel Tenev. Team, philosophy, awards, and contact details.'
    : studioData?.seo?.description ||
      'Studio Tenev er et arkitektkontor etablert av sivilarkitekt MNAL Daniel Tenev i Strandgaten 86 i Bergen sentrum. Les om kontoret, ansatte og kontaktinformasjon.';

  return buildPageMetadata({
    locale,
    basePath: '/studio',
    title,
    description,
    ogImage: {
      url: studioData?.seo?.ogImage,
      alt: studioData?.seo?.ogImageAlt,
    },
    noIndex: studioData?.seo?.noIndex === true,
  });
}

export default async function StudioPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const [studioData, siteSettings] = await Promise.all([
    getStudioData(),
    getSiteSettings(),
  ]);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(lang, [
    { name: 'Studio', path: localizePath('/studio', lang) },
  ]);

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <StudioContent studioData={studioData} siteSettings={siteSettings} />
    </Layout>
  );
}
