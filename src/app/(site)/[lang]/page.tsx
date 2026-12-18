import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import HomeGrid, { GridItemRef } from '@/components/HomeGrid';
import { getFrontpageData } from '@/sanity/client';
import { isValidLocale } from '@/i18n/routing';
import { buildPageMetadata } from '@/utils/seo';

export const revalidate = 3600;

interface FrontpagePayload {
  featuredContent?: GridItemRef[];
  seo?: {
    title?: string;
    titleEn?: string;
    description?: string;
    descriptionEn?: string;
    ogImage?: string;
    ogImageAlt?: string;
    noIndex?: boolean;
  };
  defaultOgImage?: string;
  defaultOgImageAlt?: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = isValidLocale(lang) ? lang : 'no';
  const isEn = locale === 'en';
  const data = await getFrontpageData<FrontpagePayload>();

  const title = isEn
    ? data?.seo?.titleEn || 'Studio Tenev — Architecture Studio in Bergen, Norway'
    : data?.seo?.title || 'Studio Tenev — Arkitekt i Bergen | Sivilarkitekt MNAL';

  const description = isEn
    ? data?.seo?.descriptionEn ||
      'Norwegian architecture studio in Bergen founded by architect MNAL Daniel Tenev. Bespoke houses, Nordic timber cabins, adaptive reuse, interiors, and cultural buildings.'
    : data?.seo?.description ||
      'Arkitektkontor i Bergen sentrum ledet av sivilarkitekt MNAL Daniel Tenev. Nybygg, enebolig, hytte, tilbygg, rehabilitering, transformasjon, byggesøknad og kulturbygg.';

  return buildPageMetadata({
    locale,
    basePath: '/',
    title,
    description,
    ogImage: {
      url: data?.seo?.ogImage || data?.defaultOgImage,
      alt: data?.seo?.ogImageAlt || data?.defaultOgImageAlt,
    },
    noIndex: data?.seo?.noIndex === true,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const data = await getFrontpageData<FrontpagePayload>();
  const featuredContent = data?.featuredContent || [];

  return (
    <Layout>
      <div id="home-container" className="w-full">
        <h1 className="sr-only">
          {isEn
            ? 'Studio Tenev — Architecture Studio in Bergen, Norway'
            : 'Studio Tenev — Arkitektkontor i Bergen'}
        </h1>
        {featuredContent.length > 0 && (
          <div id="main-content">
            <HomeGrid items={featuredContent} />
          </div>
        )}
      </div>
    </Layout>
  );
}
