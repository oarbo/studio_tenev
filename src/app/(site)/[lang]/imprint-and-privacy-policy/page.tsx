import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import { getSiteSettings, getProjectCreditsData, getImprintPageData } from '@/sanity/client';
import ImprintContent, { ProjectCreditItem, type ImprintPageData } from '@/components/ImprintContent';
import { isValidLocale, localizePath } from '@/i18n/routing';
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
    basePath: '/imprint-and-privacy-policy',
    title: isEn
      ? 'Imprint and Privacy Policy — Studio Tenev'
      : 'Kolofon og personvern — Studio Tenev',
    description: isEn
      ? 'Imprint, copyright, photography credits, and GDPR privacy policy for Studio Tenev AS in Bergen, Norway.'
      : 'Kolofon, opphavsrett, fotografkrediteringer og personvernerklæring for Studio Tenev AS i Bergen.',
  });
}

export default async function ImprintAndPrivacyPolicyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const [siteSettings, credits, imprintData] = await Promise.all([
    getSiteSettings(),
    getProjectCreditsData<ProjectCreditItem[]>(),
    getImprintPageData<ImprintPageData>(),
  ]);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(lang, [
    {
      name: isEn ? 'Imprint and Privacy policy' : 'Kolofon og personvern',
      path: localizePath('/imprint-and-privacy-policy', lang),
    },
  ]);

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <ImprintContent
        studioName={siteSettings?.studioName}
        address={siteSettings?.address}
        orgNumber={siteSettings?.orgNumber}
        contactEmail={siteSettings?.contactEmail}
        credits={credits}
        pageData={imprintData}
      />
    </Layout>
  );
}
