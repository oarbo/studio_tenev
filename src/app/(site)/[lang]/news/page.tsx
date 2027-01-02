import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import { getNewsData } from '@/sanity/client';
import NewsList, { ExpandingListItem } from '@/components/NewsList';
import { SanityHotspot } from '@/components/SanityImage';
import { formatTypography, renderTypography } from '@/utils/typography';
import { isValidLocale, localizePath, SITE_URL } from '@/i18n/routing';
import { buildBreadcrumbJsonLd, buildPageMetadata, safeJsonLdStringify } from '@/utils/seo';
import { withSanityImageParams } from '@/utils/sanityImage';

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
    basePath: '/news',
    title: isEn
      ? 'News — Awards, Publications & Exhibitions | Studio Tenev'
      : 'Nyheter — Priser, Publikasjoner & Utstillinger | Studio Tenev',
    description: isEn
      ? 'News, awards, lectures, exhibitions, and international architectural publications from Studio Tenev in Bergen, Norway.'
      : 'Nyheter, priser, foredrag, utstillinger og publikasjoner fra Studio Tenev Arkitekter i Bergen.',
  });
}

interface NewsData {
  _id: string;
  title: string;
  titleEn?: string;
  image?: string;
  imageAlt?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
  link?: string;
  date: string;
  tag?: string;
  summary?: string;
  summaryEn?: string;
}

export default async function NewsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const news = await getNewsData<NewsData[]>();

  const expandingItems: ExpandingListItem[] = news.map((n: NewsData) => {
    const dateObj = new Date(n.date);
    const formattedDate = !isNaN(dateObj.getTime())
      ? `${String(dateObj.getDate()).padStart(2, '0')}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${dateObj.getFullYear()}`
      : n.date;

    return {
      _id: n._id,
      tag: n.tag,
      date: formattedDate,
      title: formatTypography(n.title),
      titleEn: n.titleEn ? formatTypography(n.titleEn, 'en-GB') : undefined,
      image: n.image,
      imageAlt: n.imageAlt,
      imageLqip: n.imageLqip,
      imageAspectRatio: n.imageAspectRatio,
      imageHotspot: n.imageHotspot,
      content: n.summary ? (
        <div className="flex flex-col">
          {n.summary.split(/\n\s*\n/).map((para, i) => (
            <p key={i}>{renderTypography(para.trim(), 'nb')}</p>
          ))}
        </div>
      ) : null,
      contentEn: n.summaryEn ? (
        <div className="flex flex-col">
          {n.summaryEn.split(/\n\s*\n/).map((para, i) => (
            <p key={i}>{renderTypography(para.trim(), 'en-GB')}</p>
          ))}
        </div>
      ) : undefined,
      link: n.link,
    };
  });

  const newsBaseUrl = `${SITE_URL}${localizePath('/news', lang)}`;
  const newsJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: isEn
          ? 'News, Awards & Publications — Studio Tenev'
          : 'Nyheter, priser og publikasjoner — Studio Tenev',
        itemListElement: news.map((n: NewsData, idx: number) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'NewsArticle',
            headline: isEn && n.titleEn ? n.titleEn : n.title,
            datePublished: n.date,
            inLanguage: isEn ? 'en-GB' : 'nb-NO',
            description: (isEn ? n.summaryEn || n.summary : n.summary || n.summaryEn) || undefined,
            image: n.image
              ? withSanityImageParams(n.image, { w: 1200, auto: 'format' })
              : undefined,
            url: n.link || `${newsBaseUrl}#news-${n._id}`,
            author: {
              '@type': 'Organization',
              '@id': `${SITE_URL}/#organization`,
              name: 'Studio Tenev',
            },
          },
        })),
      },
      buildBreadcrumbJsonLd(lang, [
        { name: isEn ? 'News' : 'Nyheter', path: localizePath('/news', lang) },
      ]),
    ],
  };

  return (
    <Layout noPadding>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(newsJsonLd) }}
      />
      <div className="w-full flex flex-col mb-mobile-module-gap md:landscape:mb-42 xl:mb-42 pt-content-top">
        <h1 className="sr-only">
          {isEn
            ? 'News — Awards, Publications & Updates from Studio Tenev'
            : 'Nyheter — Priser, publikasjoner og oppdateringer fra Studio Tenev'}
        </h1>
        {expandingItems.length > 0 && (
          <div className="w-full px-side-padding">
            <NewsList items={expandingItems} />
          </div>
        )}
      </div>
    </Layout>
  );
}
