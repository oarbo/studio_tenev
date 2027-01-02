import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import ApplicationsContent from '@/components/ApplicationsContent';
import { getApplicationsData } from '@/sanity/client';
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
    basePath: '/applications',
    title: isEn ? 'Applications — Careers | Studio Tenev' : 'Søknader — Jobb hos Studio Tenev',
    description: isEn
      ? 'Open applications and internships at Studio Tenev Architects in Bergen, Norway. Send your portfolio and CV.'
      : 'Åpne søknader og praksisplasser hos Studio Tenev Arkitekter i Bergen. Send gjerne portefølje og CV.',
  });
}

export default async function ApplicationsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const applications = await getApplicationsData<{ text?: string; textEn?: string }>();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(lang, [
    { name: isEn ? 'Applications' : 'Søknader', path: localizePath('/applications', lang) },
  ]);

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <ApplicationsContent text={applications?.text} textEn={applications?.textEn} />
    </Layout>
  );
}
