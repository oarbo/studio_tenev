import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import { getProjectsData } from '@/sanity/client';
import WorkFilter from '@/components/WorkFilter';
import WorkCategoryNav from '@/components/WorkCategoryNav';
import ProjectCarousel from '@/components/ProjectCarousel';
import WorkMobileFeed from '@/components/WorkMobileFeed';
import WorkMobileCategoryDock from '@/components/WorkMobileCategoryDock';
import { ProjectListItem } from '@/components/ProjectList';
import { SanityHotspot } from '@/components/SanityImage';
import { isValidLocale, localizePath, SITE_URL } from '@/i18n/routing';
import { extractPlainTextFromBlocks } from '@/utils/format';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/utils/seo';
import { withSanityImageParams } from '@/utils/sanityImage';
import type { PortableTextBlock } from '@portabletext/types';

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
    basePath: '/work',
    title: isEn
      ? 'Work — Selected Architecture Projects | Studio Tenev'
      : 'Prosjekter — Enebolig, Hytte, Transformasjon & Kulturbygg | Studio Tenev',
    description: isEn
      ? 'Selected architectural works by Studio Tenev in Bergen, across Norway and Europe: private residences, Nordic timber cabins, adaptive reuse, interiors, offices, and cultural buildings.'
      : 'Utvalgte arkitekturprosjekter og komplett prosjektoversikt fra Studio Tenev i Bergen. Eneboliger, fritidsboliger, tilbygg, transformasjon, rehabilitering, interiør og kulturbygg.',
  });
}

interface ProjectData {
  _id: string;
  title: string;
  titleEn?: string;
  slug?: string;
  showInCarousel?: boolean;
  summary?: string;
  summaryEn?: string;
  firstTextBlock?: PortableTextBlock[];
  firstTextBlockEn?: PortableTextBlock[];
  body?: PortableTextBlock[];
  hasProjectPage?: boolean;
  category?: string;
  startYear?: number;
  completionYear?: number;
  buildYear?: number;
  location?: string;
  type?: string[];
  use?: string[];
  status?: string;
  statusEn?: string;
  client?: string;
  contractor?: string;
  photographer?: string;
  team?: string[];
  size?: { value: number; unit: string };
  coverImage?: string;
  coverImageLqip?: string;
  coverImageHotspot?: SanityHotspot;
  coverImageAspectRatio?: number;
  coverImageAlt?: string;
  mobileCoverImage?: {
    url?: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  } | null;
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const projects = await getProjectsData<ProjectData[]>();

  const projectItems: ProjectListItem[] = projects.map((p: ProjectData) => {
    const extractedText = extractPlainTextFromBlocks(p.firstTextBlock || p.body);
    const extractedTextEn = extractPlainTextFromBlocks(p.firstTextBlockEn);

    return {
      _id: p._id,
      title: p.title,
      titleEn: p.titleEn,
      slug: p.slug,
      category: p.category,
      startYear: p.startYear,
      completionYear: p.completionYear,
      buildYear: p.buildYear,
      location: p.location,
      type: p.type,
      use: p.use,
      status: p.status,
      statusEn: p.statusEn,
      client: p.client,
      contractor: p.contractor,
      photographer: p.photographer,
      size: p.size,
      coverImage: p.coverImage,
      coverImageLqip: p.coverImageLqip,
      coverImageHotspot: p.coverImageHotspot,
      coverImageAspectRatio: p.coverImageAspectRatio,
      coverImageAlt: p.coverImageAlt,
      mobileCoverImage: p.mobileCoverImage?.url
        ? {
            url: p.mobileCoverImage.url,
            alt: p.mobileCoverImage.alt,
            aspectRatio: p.mobileCoverImage.aspectRatio,
            lqip: p.mobileCoverImage.lqip,
            hotspot: p.mobileCoverImage.hotspot,
          }
        : undefined,
      summary: p.summary?.trim() || extractedText || undefined,
      summaryEn: p.summaryEn?.trim() || extractedTextEn || undefined,
      hasProjectPage: p.hasProjectPage,
    };
  });

  const projectsWithImage = projects.filter((p) => Boolean(p.coverImage));
  const selectedForCarousel = projectsWithImage.filter((p) => p.showInCarousel !== false);
  const carouselSource = selectedForCarousel.length > 0 ? selectedForCarousel : projectsWithImage;

  const carouselItems = carouselSource.map((p: ProjectData) => ({
    _id: p._id,
    _type: 'project' as const,
    title: p.title,
    titleEn: p.titleEn,
    slug: p.slug,
    category: p.category,
    coverImageAlt: p.coverImageAlt,
    image: p.coverImage
      ? {
          url: p.coverImage,
          aspectRatio: p.coverImageAspectRatio || 1.4,
          lqip: p.coverImageLqip,
          hotspot: p.coverImageHotspot,
        }
      : undefined,
    mobileImage: p.mobileCoverImage?.url
      ? {
          url: p.mobileCoverImage.url,
          alt: p.mobileCoverImage.alt,
          aspectRatio: p.mobileCoverImage.aspectRatio || 0.75,
          lqip: p.mobileCoverImage.lqip,
          hotspot: p.mobileCoverImage.hotspot,
        }
      : undefined,
    coverImage: p.coverImage,
  }));

  const workJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: isEn
          ? 'Architecture Projects — Studio Tenev'
          : 'Arkitekturprosjekter — Studio Tenev',
        itemListElement: projectItems.map((p, idx) => {
          const name = isEn && p.titleEn ? p.titleEn : p.title;
          const desc = isEn ? p.summaryEn || p.summary : p.summary || p.summaryEn;
          const itemPath =
            p.hasProjectPage && p.slug
              ? localizePath(`/work/${p.slug}`, lang)
              : localizePath('/work', lang);

          return {
            '@type': 'ListItem',
            position: idx + 1,
            item: {
              '@type': 'CreativeWork',
              name,
              description: desc || undefined,
              dateCreated: p.completionYear
                ? String(p.completionYear)
                : p.startYear
                ? String(p.startYear)
                : undefined,
              locationCreated: p.location
                ? {
                    '@type': 'Place',
                    name: p.location,
                  }
                : undefined,
              url: `${SITE_URL}${itemPath}`,
              image: p.coverImage
                ? withSanityImageParams(p.coverImage, { w: 1200, auto: 'format' })
                : undefined,
            },
          };
        }),
      },
      buildBreadcrumbJsonLd(lang, [
        { name: isEn ? 'Work' : 'Arbeid', path: localizePath('/work', lang) },
      ]),
    ],
  };

  return (
    <Layout noPadding={true}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(workJsonLd) }}
      />
      <div className="w-full flex flex-col mb-[calc(1*var(--fm))] md:mb-42 relative">
        <h1 className="sr-only">
          {isEn
            ? 'Work — Architecture Projects by Studio Tenev'
            : 'Arbeid — Arkitekturprosjekter av Studio Tenev'}
        </h1>

        <section className="relative w-full">
          {/* Tablet (md til < xl) kategorimeny øverst — skjult på mobil og desktop */}
          <div className="hidden md:flex xl:hidden absolute top-0 left-0 right-0 z-10 justify-center items-center pt-[calc(4.25rem+1em)] pb-0 px-side-padding pointer-events-none">
            <WorkCategoryNav className="pointer-events-auto" />
          </div>

          {/* Mobil (< md): vertikal stabling lik landingssiden med kun prosjekttittel */}
          <div className="block md:hidden w-full">
            <WorkMobileFeed items={carouselItems} />
          </div>

          {/* Tablet & Desktop (>= md): uendret karusell */}
          <div id="project-carousel" className="hidden md:block w-full">
            <ProjectCarousel items={carouselItems} />
          </div>
        </section>
        {projectItems.length > 0 && (
          <div id="project-list" className="w-full mt-0 pt-16 md:pt-[5.5rem] xl:pt-[6rem] scroll-mt-0">
            <WorkFilter items={projectItems} />
          </div>
        )}

        {/* Mobil (< md): sticky kategorivelger som følger med helt til bunnen av prosjektlisten */}
        <WorkMobileCategoryDock />
      </div>
    </Layout>
  );
}
