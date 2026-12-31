import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Layout from '@/components/Layout';
import SanityImage, { SanityHotspot } from '@/components/SanityImage';
import ProjectSlideshow, { SlideshowImage } from '@/components/ProjectSlideshow';
import ProjectMediaCarousel, { ProjectMediaSlide } from '@/components/ProjectMediaCarousel';
import NewsList, { ExpandingListItem } from '@/components/NewsList';
import ProjectDetailHeaderRow from '@/components/ProjectDetailHeaderRow';
import MoreProjectsSection from '@/components/MoreProjectsSection';
import Footer from '@/components/Footer';
import ProjectMobileColumns from '@/components/ProjectMobileColumns';
import { ProjectLocalizedTextBlock, ProjectLocalizedCaption } from '@/components/ProjectLocalizedText';
import {
  noCdnClient,
  getAllProjectSlugsQuery,
  getProjectBySlug,
  getAllProjectsSummary,
} from '@/sanity/client';
import { PortableText } from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';
import {
  formatTypography,
  formatPortableText,
  portableTextComponents,
  renderTypography,
} from '@/utils/typography';
import { extractPlainTextFromBlocks, getContentGridClassAndSizes } from '@/utils/format';
import {
  formatProjectLocation,
  translateCountry,
  translateLocationName,
} from '@/utils/locationTranslations';
import {
  SUPPORTED_LOCALES,
  SITE_URL,
  isValidLocale,
  localizePath,
} from '@/i18n/routing';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/utils/seo';
import { withSanityImageParams } from '@/utils/sanityImage';
import { selectRelatedProjects } from '@/utils/relatedProjects';

export const revalidate = 3600;

export async function generateStaticParams() {
  const projects: Array<{ slug: string }> = await noCdnClient
    .fetch(getAllProjectSlugsQuery)
    .catch(() => []);
  const params: Array<{ lang: string; slug: string }> = [];
  for (const lang of SUPPORTED_LOCALES) {
    for (const p of projects || []) {
      if (p.slug) params.push({ lang, slug: p.slug });
    }
  }
  return params;
}

interface GalleryItem {
  url: string;
  alt?: string;
  caption?: string;
  captionEn?: string;
  aspectRatio?: number;
  lqip?: string;
  hotspot?: SanityHotspot;
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
  mobileImage?: {
    url?: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  };
  filename?: string;
  size?: string;
}

interface RelatedProjectSummary {
  _id: string;
  title: string;
  titleEn?: string;
  slug: string;
  category?: string;
  team?: string[] | string;
  client?: string;
  contractor?: string;
  use?: string | string[];
  type?: string | string[];
  coverImage?: string;
  coverImageLqip?: string;
  coverImageAspectRatio?: number;
  coverImageHotspot?: SanityHotspot;
}

interface ColumnItem {
  _type: 'columnImage' | 'columnVideo' | 'columnText' | 'columnBlank';
  _key: string;
  title?: string;
  titleEn?: string;
  text?: PortableTextBlock[];
  textEn?: PortableTextBlock[];
  caption?: string;
  captionEn?: string;
  aspectRatio?: string;
  image?: string;
  imageAlt?: string;
  imageFilename?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
  videoUrl?: string;
}

export interface CarouselMediaItem {
  _type?: string;
  _key?: string;
  type?: 'image' | 'video';
  url?: string;
  videoUrl?: string;
  posterUrl?: string;
  alt?: string;
  caption?: string;
  captionEn?: string;
  aspectRatio?: number;
  lqip?: string;
  hotspot?: SanityHotspot;
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
  mobileImage?: {
    url?: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  };
  filename?: string;
  size?: string;
}

interface ContentBlock {
  _type:
    | 'textBlock'
    | 'imageBlock'
    | 'videoBlock'
    | 'slideshowBlock'
    | 'metadataBlock'
    | 'columnsBlock'
    | 'carouselBlock'
    | 'newsBlock'
    | string;
  _key: string;
  disabled?: boolean;
  text?: PortableTextBlock[];
  textEn?: PortableTextBlock[];
  caption?: string;
  captionEn?: string;
  size?: string;
  image?: string;
  imageAlt?: string;
  imageFilename?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
  videoUrl?: string;
  title?: string;
  titleEn?: string;
  isDrawings?: boolean;
  singleSlide?: boolean;
  items?: CarouselMediaItem[];
  newsItems?: RelatedNewsItem[];
  images?: (SlideshowImage & { filename?: string })[];
  columnsCount?: string;
  verticalAlign?: string;
  columns?: ColumnItem[];
}

interface RelatedNewsItem {
  _id: string;
  title: string;
  titleEn?: string;
  tag?: string;
  date: string;
  link?: string;
  summary?: string;
  summaryEn?: string;
  image?: string;
  imageAlt?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
}

interface ProjectData {
  _id: string;
  _updatedAt?: string;
  title: string;
  titleEn?: string;
  slug?: string;
  category?: string;
  summary?: string;
  summaryEn?: string;
  startYear?: number;
  completionYear?: number;
  buildYear?: number;
  location?: string;
  country?: string;
  type?: string | string[];
  use?: string | string[];
  status?: string;
  statusEn?: string;
  client?: string;
  contractor?: string;
  photographer?: string;
  renderingFirm?: string;
  role?: string;
  roleEn?: string;
  team?: string[];
  size?: { value: number; unit: string };
  seo?: {
    title?: string;
    titleEn?: string;
    description?: string;
    descriptionEn?: string;
    ogImage?: string;
    ogImageAlt?: string;
    noIndex?: boolean;
  };
  hasProjectPage?: boolean;
  coverImage?: string;
  coverImageFilename?: string;
  coverImageLqip?: string;
  coverImageAspectRatio?: number;
  coverImageHotspot?: SanityHotspot;
  coverImageAlt?: string;
  mobileCoverImage?: {
    url: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  };
  carouselMedia?: CarouselMediaItem[];
  gallery?: GalleryItem[];
  body?: PortableTextBlock[];
  contentBlocks?: ContentBlock[];
  relatedNews?: RelatedNewsItem[];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = isValidLocale(lang) ? lang : 'no';
  const isEn = locale === 'en';

  const project = await getProjectBySlug<ProjectData>(slug);

  if (!project) {
    return {
      title: isEn ? 'Project Not Found — Studio Tenev' : 'Prosjekt ikke funnet — Studio Tenev',
      robots: { index: false, follow: true },
    };
  }

  const displayTitle = isEn && project.titleEn ? project.titleEn : project.title;
  const firstTextBlock = (project.contentBlocks || []).find(
    (b) =>
      !b.disabled &&
      b._type === 'textBlock' &&
      ((Array.isArray(b.text) && b.text.length > 0) ||
        (Array.isArray(b.textEn) && b.textEn.length > 0))
  );

  const snippet = isEn
    ? (
        project.summaryEn?.trim() ||
        extractPlainTextFromBlocks(firstTextBlock?.textEn) ||
        project.summary?.trim() ||
        extractPlainTextFromBlocks(firstTextBlock?.text || project.body)
      ).slice(0, 155)
    : (
        project.summary?.trim() ||
        extractPlainTextFromBlocks(firstTextBlock?.text || project.body)
      ).slice(0, 155);

  const cleanLocation = translateLocationName(project.location, locale);
  const titleLower = displayTitle.toLowerCase();
  const locLower = cleanLocation.toLowerCase();

  let autoTitle: string;
  if (!cleanLocation || titleLower.includes(locLower)) {
    autoTitle = `${displayTitle} — Studio Tenev`;
  } else if (locLower.includes(titleLower)) {
    autoTitle = `${cleanLocation} — Studio Tenev`;
  } else {
    autoTitle = `${displayTitle}, ${cleanLocation} — Studio Tenev`;
  }

  const pageTitle = isEn
    ? project.seo?.titleEn || autoTitle
    : project.seo?.title || autoTitle;

  const fallbackDesc = isEn
    ? `${displayTitle}${cleanLocation ? ` in ${cleanLocation}` : ''} — Architectural project by Studio Tenev, Bergen, Norway.`
    : `${displayTitle}${cleanLocation ? ` i ${cleanLocation}` : ''} — Arkitekturprosjekt av Studio Tenev i Bergen.`;

  const description = isEn
    ? project.seo?.descriptionEn || snippet || fallbackDesc
    : project.seo?.description || snippet || fallbackDesc;

  const basePath = `/work/${project.slug || slug}`;
  const ogImageUrl = project.seo?.ogImage || project.coverImage;
  const ogImageAlt = project.seo?.ogImageAlt || project.coverImageAlt || displayTitle;

  return buildPageMetadata({
    locale,
    basePath,
    title: pageTitle,
    description,
    ogType: 'article',
    ogImage: ogImageUrl ? { url: ogImageUrl, alt: ogImageAlt } : undefined,
    noIndex: project.seo?.noIndex === true || project.hasProjectPage === false,
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }

  const isEn = lang === 'en';
  const [project, allProjectsSummary] = await Promise.all([
    getProjectBySlug<ProjectData>(slug),
    getAllProjectsSummary<RelatedProjectSummary[]>(),
  ]);

  if (!project) {
    notFound();
  }

  const displayTitle = isEn && project.titleEn ? project.titleEn : project.title;

  // Relaterte prosjekter nederst (samme team, utbygger/entreprenør og hovedkategori)
  const selectedProjects = selectRelatedProjects(project, allProjectsSummary, 6);

  // 1. TOP CAROUSEL: All project photos & videos from carouselMedia ONLY
  const photoSlides: ProjectMediaSlide[] = [];
  const seenUrls = new Set<string>();

  const addTopSlide = (slide: ProjectMediaSlide) => {
    const mediaKey = (slide.videoUrl || slide.url || '').trim().toLowerCase();
    if (!mediaKey || seenUrls.has(mediaKey)) return;
    seenUrls.add(mediaKey);
    photoSlides.push(slide);
  };

  if (project.carouselMedia && project.carouselMedia.length > 0) {
    for (const item of project.carouselMedia) {
      if (item.hideOnDesktop) continue;
      if (item.videoUrl) {
        addTopSlide({
          _key: item._key || item.videoUrl,
          videoUrl: item.videoUrl,
          posterUrl: item.posterUrl,
          type: 'video',
          alt: item.alt || displayTitle,
          aspectRatio: item.aspectRatio,
          lqip: item.lqip,
        });
      } else if (item.url) {
        addTopSlide({
          _key: item._key || item.url,
          url: item.url,
          type: 'image',
          alt: item.alt || displayTitle,
          caption: item.caption,
          captionEn: item.captionEn,
          aspectRatio: item.aspectRatio || 1.4,
          lqip: item.lqip,
          hotspot: item.hotspot,
        });
      }
    }
  }

  if (photoSlides.length === 0 && project.coverImage) {
    addTopSlide({
      _key: 'cover-image',
      url: project.coverImage,
      type: 'image',
      alt: project.coverImageAlt || displayTitle,
      aspectRatio: project.coverImageAspectRatio || 1.4,
      lqip: project.coverImageLqip,
      hotspot: project.coverImageHotspot,
    });
  }

  // Legacy drawings fallback
  const drawingSlides: ProjectMediaSlide[] = [];
  const isPlanOrDrawing = (
    caption?: string,
    alt?: string,
    title?: string,
    filename?: string
  ): boolean => {
    const str = `${caption || ''} ${alt || ''} ${title || ''} ${filename || ''}`.toLowerCase();
    return /\b(plan|plantegning|situasjonsplan|snitt|fasade|tegning|linjetegning|diagram|skisse|etasje|section|elevation|drawing)\b/i.test(
      str
    );
  };

  if (
    (!project.contentBlocks || project.contentBlocks.length === 0) &&
    project.gallery &&
    project.gallery.length > 0
  ) {
    for (const item of project.gallery) {
      if (!item.url) continue;
      if (isPlanOrDrawing(item.caption, item.alt, undefined, item.filename)) {
        drawingSlides.push({
          _key: item.url,
          url: item.url,
          alt: item.caption || item.alt || displayTitle,
          caption: item.caption,
          captionEn: item.captionEn,
          aspectRatio: item.aspectRatio || 1.4,
          lqip: item.lqip,
          hotspot: item.hotspot,
        });
      }
    }
  }

  // Hjelpefunksjon for å deduplisere og formatere nyhetssaker for NewsList
  const buildNewsListItems = (rawList?: RelatedNewsItem[]): ExpandingListItem[] => {
    const seen = new Set<string>();
    const unique = (rawList || []).filter((n) => {
      if (!n) return false;
      const cleanId = (n._id || '').replace(/^drafts\./, '');
      if (!cleanId || seen.has(cleanId)) return false;
      seen.add(cleanId);
      return true;
    });

    return unique.map((n) => {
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
  };

  const relatedNewsItems = buildNewsListItems(project.relatedNews);
  const hasExplicitNewsBlock = (project.contentBlocks || []).some(
    (b) => b._type === 'newsBlock'
  );

  const activeBlocks = (project.contentBlocks || []).filter(
    (b) => !b.disabled && b._type !== 'metadataBlock'
  );

  const firstTextBlock = activeBlocks.find(
    (b) => b._type === 'textBlock' && (b.text || b.title || b.textEn || b.titleEn)
  );

  const renderGridBlock = (block: ContentBlock) => {
    if (block._type === 'textBlock' && (block.text || block.title || block.textEn || block.titleEn)) {
      return (
        <div key={block._key} className="md:col-span-12 xl:col-start-3 xl:col-span-8 text-[1rem] text-black">
          <ProjectLocalizedTextBlock
            title={block.title}
            titleEn={block.titleEn}
            text={block.text}
            textEn={block.textEn}
          />
        </div>
      );
    }

    if (block._type === 'imageBlock' && block.image) {
      const { gridClass, sizes } = getContentGridClassAndSizes(block.size, {
        fullBleedOnDesktop: true,
      });
      const altText =
        block.imageAlt || (isEn ? block.captionEn || block.caption : block.caption) || displayTitle;
      return (
        <div key={block._key} className={`${gridClass} group relative flex flex-col`}>
          <div
            className="relative w-full bg-transparent"
            style={{ aspectRatio: block.imageAspectRatio || 1.33 }}
          >
            <SanityImage
              src={block.image}
              alt={altText}
              fill
              className="object-cover overflow-hidden"
              sizes={sizes}
              lqip={block.imageLqip}
              hotspot={block.imageHotspot}
            />
          </div>
          {(block.caption || block.captionEn) && (
            <ProjectLocalizedCaption caption={block.caption} captionEn={block.captionEn} />
          )}
        </div>
      );
    }

    if (block._type === 'videoBlock' && block.videoUrl) {
      const { gridClass } = getContentGridClassAndSizes(block.size, { fullBleedOnDesktop: true });
      return (
        <div key={block._key} className={`${gridClass} group relative flex flex-col`}>
          <div className="relative w-full bg-transparent aspect-video">
            <video
              src={block.videoUrl}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover overflow-hidden"
            />
          </div>
          {(block.caption || block.captionEn) && (
            <ProjectLocalizedCaption caption={block.caption} captionEn={block.captionEn} />
          )}
        </div>
      );
    }

    if (block._type === 'carouselBlock' && block.items && block.items.length > 0) {
      const blockSize = block.size || 'large';
      const { gridClass } = getContentGridClassAndSizes(blockSize, { fullBleedOnDesktop: true });
      const slides: ProjectMediaSlide[] = block.items.map((item) => ({
        _key: item._key || item.url || item.videoUrl,
        url: item.url,
        videoUrl: item.videoUrl,
        posterUrl: item.posterUrl,
        type: item.type,
        alt: item.alt || block.title || displayTitle,
        caption: item.caption,
        captionEn: item.captionEn,
        aspectRatio: item.aspectRatio || 1.4,
        lqip: item.lqip,
        hotspot: item.hotspot,
      }));

      return (
        <div key={block._key} className={gridClass}>
          <ProjectSlideshow slides={slides} title={block.title} size={blockSize} />
        </div>
      );
    }

    if (block._type === 'slideshowBlock' && block.images && block.images.length > 0) {
      const { gridClass } = getContentGridClassAndSizes(block.size, { fullBleedOnDesktop: true });
      const slides: ProjectMediaSlide[] = block.images.map((img) => ({
        url: img.url,
        alt: img.alt || block.title || displayTitle,
        caption: img.caption,
        aspectRatio: img.aspectRatio || 1.4,
        lqip: img.lqip,
        hotspot: img.hotspot,
      }));

      return (
        <div key={block._key} className={gridClass}>
          <ProjectSlideshow slides={slides} title={block.title} size={block.size} />
        </div>
      );
    }

    if (block._type === 'columnsBlock' && block.columns && block.columns.length > 0) {
      const colsCount =
        block.columnsCount === '3'
          ? 3
          : block.columnsCount === '2'
          ? 2
          : Math.min(block.columns.length, 3);
      const colGridClass =
        block.size === 'large'
          ? 'md:col-start-1 md:col-span-12'
          : block.size === 'small'
          ? 'md:col-span-12 xl:col-start-4 xl:col-span-6'
          : 'md:col-span-12 xl:col-start-3 xl:col-span-8';
      const alignClass =
        block.verticalAlign === 'center'
          ? 'items-center'
          : block.verticalAlign === 'bottom'
          ? 'items-end'
          : 'items-start';

      return (
        <div key={block._key} className={colGridClass}>
          <div
            className={`grid grid-cols-1 ${
              colsCount === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
            } gap-x-fm-1 gap-y-6 ${alignClass}`}
          >
            {block.columns.map((col) => {
              if (col._type === 'columnImage' && col.image) {
                const colAlt =
                  col.imageAlt || (isEn ? col.captionEn || col.caption : col.caption) || displayTitle;
                return (
                  <div key={col._key} className="flex flex-col">
                    <div
                      className="relative w-full bg-transparent"
                      style={{
                        aspectRatio:
                          col.imageAspectRatio ||
                          (col.aspectRatio === 'square'
                            ? 1
                            : col.aspectRatio === 'portrait'
                            ? 0.75
                            : 1.33),
                      }}
                    >
                      <SanityImage
                        src={col.image}
                        alt={colAlt}
                        fill
                        className="object-cover overflow-hidden"
                        sizes={`(max-width: 768px) 100vw, ${Math.round(100 / colsCount)}vw`}
                        lqip={col.imageLqip}
                        hotspot={col.imageHotspot}
                      />
                    </div>
                    {(col.caption || col.captionEn) && (
                      <ProjectLocalizedCaption caption={col.caption} captionEn={col.captionEn} />
                    )}
                  </div>
                );
              }
              if (col._type === 'columnVideo' && col.videoUrl) {
                return (
                  <div key={col._key} className="flex flex-col">
                    <div className="relative w-full bg-transparent aspect-video">
                      <video
                        src={col.videoUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover overflow-hidden"
                      />
                    </div>
                    {(col.caption || col.captionEn) && (
                      <ProjectLocalizedCaption caption={col.caption} captionEn={col.captionEn} />
                    )}
                  </div>
                );
              }
              if (col._type === 'columnText' && (col.text || col.title || col.textEn || col.titleEn)) {
                return (
                  <div key={col._key} className="flex flex-col text-[1rem] text-black">
                    <ProjectLocalizedTextBlock
                      title={col.title}
                      titleEn={col.titleEn}
                      text={col.text}
                      textEn={col.textEn}
                    />
                  </div>
                );
              }
              if (col._type === 'columnBlank') {
                return <div key={col._key} className="hidden md:block" />;
              }
              return null;
            })}
          </div>
        </div>
      );
    }

    return null;
  };

  type SectionItem =
    | { type: 'grid'; id: string; blocks: ContentBlock[] }
    | { type: 'carousel'; id: string; block: ContentBlock }
    | { type: 'news'; id: string; items: ExpandingListItem[] };

  const contentSections: SectionItem[] = [];
  let currentGridBlocks: ContentBlock[] = [];
  let autoNewsInserted = false;

  const flushGrid = () => {
    if (currentGridBlocks.length > 0) {
      contentSections.push({
        type: 'grid',
        id: currentGridBlocks[0]._key,
        blocks: currentGridBlocks,
      });
      currentGridBlocks = [];
    }
  };

  for (const b of activeBlocks) {
    if (b._type === 'carouselBlock' && b.items && b.items.length > 0) {
      flushGrid();
      contentSections.push({ type: 'carousel', id: b._key, block: b });
    } else if (b._type === 'newsBlock') {
      const explicitItems = buildNewsListItems(b.newsItems);
      const blockNewsItems = explicitItems.length > 0 ? explicitItems : relatedNewsItems;
      if (blockNewsItems.length > 0) {
        flushGrid();
        contentSections.push({ type: 'news', id: b._key, items: blockNewsItems });
      }
    } else {
      currentGridBlocks.push(b);
      // Automatisk plassering av tilknyttede nyheter rett under første brødtekstblokk
      // (før bilder og siste karusell), med mindre redaktøren har lagt inn en egen newsBlock.
      if (
        !hasExplicitNewsBlock &&
        !autoNewsInserted &&
        relatedNewsItems.length > 0 &&
        firstTextBlock &&
        b._key === firstTextBlock._key
      ) {
        flushGrid();
        contentSections.push({
          type: 'news',
          id: 'auto-related-news',
          items: relatedNewsItems,
        });
        autoNewsInserted = true;
      }
    }
  }

  flushGrid();

  // Hvis prosjektet har contentBlocks uten textBlock, legg automatiske nyheter rett før siste karusell
  if (
    !hasExplicitNewsBlock &&
    !autoNewsInserted &&
    relatedNewsItems.length > 0 &&
    contentSections.length > 0
  ) {
    let lastCarouselIdx = -1;
    for (let i = contentSections.length - 1; i >= 0; i--) {
      if (contentSections[i].type === 'carousel') {
        lastCarouselIdx = i;
        break;
      }
    }
    const newsSection: SectionItem = {
      type: 'news',
      id: 'auto-related-news',
      items: relatedNewsItems,
    };
    if (lastCarouselIdx >= 0) {
      contentSections.splice(lastCarouselIdx, 0, newsSection);
    } else {
      contentSections.push(newsSection);
    }
    autoNewsInserted = true;
  }

  const projectPath = localizePath(`/work/${project.slug || slug}`, lang);
  const projectUrl = `${SITE_URL}${projectPath}`;
  const schemaDescription = isEn
    ? project.summaryEn?.trim() ||
      extractPlainTextFromBlocks(firstTextBlock?.textEn) ||
      project.summary?.trim() ||
      extractPlainTextFromBlocks(firstTextBlock?.text || project.body) ||
      undefined
    : project.summary?.trim() ||
      extractPlainTextFromBlocks(firstTextBlock?.text || project.body) ||
      undefined;

  const projectImageUrls = Array.from(
    new Set(
      [
        project.coverImage,
        ...photoSlides.map((s) => s.url),
      ]
        .filter((u): u is string => Boolean(u))
        .slice(0, 6)
        .map((u) => withSanityImageParams(u, { w: 1600, auto: 'format' }))
    )
  );

  const localizedLocation = translateLocationName(project.location, lang);
  const localizedCountry = translateCountry(project.country || 'Norge', lang);
  const localizedFullLocation = formatProjectLocation(
    project.location,
    project.country || 'Norge',
    lang
  );

  const projectKeywords = [
    displayTitle,
    localizedLocation,
    localizedCountry,
    ...(Array.isArray(project.type) ? project.type : project.type ? [project.type] : []),
    ...(Array.isArray(project.use) ? project.use : project.use ? [project.use] : []),
    'Studio Tenev',
    'Daniel Tenev',
  ].filter(Boolean);

  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${projectUrl}#project`,
        name: displayTitle,
        description: schemaDescription,
        inLanguage: isEn ? 'en-GB' : 'nb-NO',
        keywords: projectKeywords.join(', '),
        url: projectUrl,
        image: projectImageUrls.length > 0 ? projectImageUrls : undefined,
        dateCreated: project.completionYear
          ? String(project.completionYear)
          : project.startYear
          ? String(project.startYear)
          : undefined,
        dateModified: project._updatedAt || undefined,
        locationCreated: localizedFullLocation
          ? {
              '@type': 'Place',
              name: localizedFullLocation,
              address: {
                '@type': 'PostalAddress',
                addressLocality: localizedLocation || undefined,
                addressCountry: localizedCountry || 'NO',
              },
            }
          : undefined,
        creator: {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: 'Studio Tenev',
          url: SITE_URL,
        },
      },
      buildBreadcrumbJsonLd(lang, [
        { name: isEn ? 'Work' : 'Arbeid', path: localizePath('/work', lang) },
        { name: displayTitle, path: projectPath },
      ]),
    ],
  };

  // =========================================================
  // MOBIL 3-KOLONNERS VISNING (påvirker IKKE desktop >= md)
  // =========================================================
  const renderMobileSlide = (
    slide: ProjectMediaSlide,
    idx: number,
    _total: number,
    isPriority = false,
    _mode: 'hero' | 'carousel' | 'col3' = 'carousel'
  ) => {
    const ar = slide.aspectRatio || 1.4;
    const altText = slide.alt || displayTitle;

    return (
      <figure
        key={slide._key || slide.videoUrl || slide.url || idx}
        className="w-full px-side-padding m-0 flex flex-col"
      >
        {slide.type === 'video' && slide.videoUrl ? (
          <div className="relative w-full bg-white">
            <video
              src={slide.videoUrl}
              poster={slide.posterUrl}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-auto block"
            />
          </div>
        ) : (
          <div
            className="relative w-full bg-white"
            style={{ aspectRatio: ar }}
          >
            {slide.url ? (
              <SanityImage
                src={slide.url}
                alt={altText}
                fill
                className="object-contain"
                sizes="100vw"
                priority={isPriority}
                lqip={slide.lqip}
                hotspot={slide.hotspot}
              />
            ) : null}
          </div>
        )}
      </figure>
    );
  };

  // Del opp contentBlocks for mobil: tekst + nyheter → Kolonne 2, alle øvrige bilder/tegninger fra sidebyggeren → Kolonne 3
  const mobileTextBlocks: ContentBlock[] = [];
  const mobileNewsItems: ExpandingListItem[] = [];
  const mobileCol3Slides: ProjectMediaSlide[] = [];

  for (const b of activeBlocks) {
    if (b._type === 'textBlock' && (b.text || b.title || b.textEn || b.titleEn)) {
      mobileTextBlocks.push(b);
    } else if (b._type === 'newsBlock') {
      const explicitItems = buildNewsListItems(b.newsItems);
      mobileNewsItems.push(...(explicitItems.length > 0 ? explicitItems : relatedNewsItems));
    } else if (b._type === 'imageBlock' && b.image) {
      mobileCol3Slides.push({
        _key: b._key,
        url: b.image,
        type: 'image',
        alt: b.imageAlt || (isEn ? b.captionEn || b.caption : b.caption) || displayTitle,
        caption: b.caption,
        captionEn: b.captionEn,
        aspectRatio: b.imageAspectRatio || 1.33,
        lqip: b.imageLqip,
        hotspot: b.imageHotspot,
      });
    } else if (b._type === 'videoBlock' && b.videoUrl) {
      mobileCol3Slides.push({
        _key: b._key,
        videoUrl: b.videoUrl,
        type: 'video',
        alt: (isEn ? b.captionEn || b.caption : b.caption) || displayTitle,
        caption: b.caption,
        captionEn: b.captionEn,
        aspectRatio: 16 / 9,
      });
    } else if (b._type === 'columnsBlock' && b.columns && b.columns.length > 0) {
      for (const col of b.columns) {
        if (col._type === 'columnImage' && col.image) {
          mobileCol3Slides.push({
            _key: col._key,
            url: col.image,
            type: 'image',
            alt: col.imageAlt || (isEn ? col.captionEn || col.caption : col.caption) || displayTitle,
            caption: col.caption,
            captionEn: col.captionEn,
            aspectRatio:
              col.imageAspectRatio ||
              (col.aspectRatio === 'square'
                ? 1
                : col.aspectRatio === 'portrait'
                ? 0.75
                : 1.33),
            lqip: col.imageLqip,
            hotspot: col.imageHotspot,
          });
        } else if (col._type === 'columnVideo' && col.videoUrl) {
          mobileCol3Slides.push({
            _key: col._key,
            videoUrl: col.videoUrl,
            type: 'video',
            alt: (isEn ? col.captionEn || col.caption : col.caption) || displayTitle,
            caption: col.caption,
            captionEn: col.captionEn,
            aspectRatio: 16 / 9,
          });
        }
      }
    } else if (b._type === 'carouselBlock' && b.items && b.items.length > 0) {
      const blockTitle = isEn && b.titleEn ? b.titleEn : b.title;
      for (const item of b.items) {
        if (item.hideOnMobile) continue;
        const override = item.mobileImage?.url ? item.mobileImage : undefined;
        mobileCol3Slides.push({
          _key: item._key || override?.url || item.url || item.videoUrl,
          url: override?.url || item.url,
          videoUrl: override?.url ? undefined : item.videoUrl,
          posterUrl: override?.url ? undefined : item.posterUrl,
          type: override?.url ? 'image' : item.type,
          alt: override?.alt || item.alt || blockTitle || displayTitle,
          caption: item.caption,
          captionEn: item.captionEn,
          aspectRatio: override?.aspectRatio || item.aspectRatio || 1.4,
          lqip: override?.lqip || item.lqip,
          hotspot: override?.hotspot || item.hotspot,
          size: item.size,
        });
      }
    } else if (b._type === 'slideshowBlock' && b.images && b.images.length > 0) {
      for (const img of b.images) {
        mobileCol3Slides.push({
          _key: img.url,
          url: img.url,
          type: 'image',
          alt: img.alt || b.title || displayTitle,
          caption: img.caption,
          aspectRatio: img.aspectRatio || 1.4,
          lqip: img.lqip,
          hotspot: img.hotspot,
        });
      }
    }
  }

  // Legacy gallery fallback for Col 3 hvis ingen contentBlocks finnes
  if ((!project.contentBlocks || project.contentBlocks.length === 0) && project.gallery && project.gallery.length > 0) {
    for (const img of project.gallery) {
      if (!img.url) continue;
      mobileCol3Slides.push({
        _key: img.url,
        url: img.url,
        type: 'image',
        alt: img.caption || img.alt || displayTitle,
        caption: img.caption,
        captionEn: img.captionEn,
        aspectRatio: img.aspectRatio || 1.33,
        lqip: img.lqip,
        hotspot: img.hotspot,
      });
    }
  } else if (drawingSlides.length > 0) {
    for (const s of drawingSlides) {
      mobileCol3Slides.push(s);
    }
  }

  // Bruk automatiske relaterte nyheter dersom ingen newsBlock finnes
  const finalMobileNewsItems =
    mobileNewsItems.length > 0 ? mobileNewsItems : relatedNewsItems;

  // Mobil hovedkarusell: første bilde er alltid det samme som i prosjektoversikten på mobil (ingen hopp)
  const mobilePhotoSlides: ProjectMediaSlide[] = [];
  const mobileSeenUrls = new Set<string>();
  const addMobilePhotoSlide = (slide: ProjectMediaSlide) => {
    const key = (slide.videoUrl || slide.url || '').trim().toLowerCase();
    if (!key || mobileSeenUrls.has(key)) return;
    mobileSeenUrls.add(key);
    mobilePhotoSlides.push(slide);
  };

  if (project.mobileCoverImage?.url) {
    addMobilePhotoSlide({
      _key: 'mobile-cover-image',
      url: project.mobileCoverImage.url,
      type: 'image',
      alt: project.mobileCoverImage.alt || project.coverImageAlt || displayTitle,
      aspectRatio: project.mobileCoverImage.aspectRatio || 0.75,
      lqip: project.mobileCoverImage.lqip,
      hotspot: project.mobileCoverImage.hotspot,
    });
  } else if (project.coverImage) {
    addMobilePhotoSlide({
      _key: 'mobile-cover-fallback',
      url: project.coverImage,
      type: 'image',
      alt: project.coverImageAlt || displayTitle,
      aspectRatio: project.coverImageAspectRatio || 1.4,
      lqip: project.coverImageLqip,
      hotspot: project.coverImageHotspot,
    });
  }
  if (project.carouselMedia && project.carouselMedia.length > 0) {
    for (const item of project.carouselMedia) {
      if (item.hideOnMobile) continue;
      const override = item.mobileImage?.url ? item.mobileImage : undefined;
      if (override?.url) {
        addMobilePhotoSlide({
          _key: item._key || override.url,
          url: override.url,
          type: 'image',
          alt: override.alt || item.alt || displayTitle,
          caption: item.caption,
          captionEn: item.captionEn,
          aspectRatio: override.aspectRatio || item.aspectRatio || 0.75,
          lqip: override.lqip,
          hotspot: override.hotspot,
        });
      } else if (item.videoUrl) {
        addMobilePhotoSlide({
          _key: item._key || item.videoUrl,
          videoUrl: item.videoUrl,
          posterUrl: item.posterUrl,
          type: 'video',
          alt: item.alt || displayTitle,
          aspectRatio: item.aspectRatio,
          lqip: item.lqip,
        });
      } else if (item.url) {
        addMobilePhotoSlide({
          _key: item._key || item.url,
          url: item.url,
          type: 'image',
          alt: item.alt || displayTitle,
          caption: item.caption,
          captionEn: item.captionEn,
          aspectRatio: item.aspectRatio || 1.4,
          lqip: item.lqip,
          hotspot: item.hotspot,
        });
      }
    }
  } else {
    for (const slide of photoSlides) {
      addMobilePhotoSlide(slide);
    }
  }

  // Kolonne 1: Hero-bilde (uten paginering), metadata, resten av karusellen (ingen flere bilder)
  const mobileCol1 = (
    <div className="w-full flex flex-col gap-mobile-module-gap">
      {mobilePhotoSlides.length > 0 &&
        renderMobileSlide(mobilePhotoSlides[0], 0, mobilePhotoSlides.length, true, 'hero')}

      <div className="w-full">
        <ProjectDetailHeaderRow project={project} />
      </div>

      {mobilePhotoSlides.length > 1 && (
        <div className="w-full flex flex-col gap-mobile-module-gap">
          {mobilePhotoSlides
            .slice(1)
            .map((slide, idx) =>
              renderMobileSlide(slide, idx + 1, mobilePhotoSlides.length, false, 'carousel')
            )}
        </div>
      )}
    </div>
  );

  // Kolonne 2: All tekst + relaterte nyheter (ingen relaterte prosjekter)
  const mobileCol2 = (
    <div className="w-full px-side-padding flex flex-col gap-mobile-module-gap">
      {mobileTextBlocks.length > 0 ? (
        mobileTextBlocks.map((block) => (
          <div key={block._key} className="w-full text-[1rem] text-black">
            <ProjectLocalizedTextBlock
              title={block.title}
              titleEn={block.titleEn}
              text={block.text}
              textEn={block.textEn}
            />
          </div>
        ))
      ) : project.body ? (
        <div className="w-full text-[1rem] text-black">
          <div className="text-measure">
            <div className="news-content !m-0 !max-w-none text-[1.125rem] leading-(--line-height)">
              <PortableText
                value={formatPortableText(project.body, isEn ? 'en-GB' : 'nb') || project.body}
                components={portableTextComponents}
              />
            </div>
          </div>
        </div>
      ) : null}

      {finalMobileNewsItems.length > 0 && (
        <div className="w-full">
          <NewsList items={finalMobileNewsItems} initialActiveId={null} variant="project" />
        </div>
      )}
    </div>
  );

  // Kolonne 3 (kun hvis prosjektet har øvrige bilder/tegninger fra sidebyggeren)
  const mobileCol3 =
    mobileCol3Slides.length > 0 ? (
      <div className="w-full flex flex-col gap-mobile-module-gap">
        {mobileCol3Slides.map((slide, idx) =>
          renderMobileSlide(slide, idx, mobileCol3Slides.length, false, 'col3')
        )}
      </div>
    ) : undefined;

  return (
    <Layout
      noPadding
      hideMobileFooter
      projectTitle={project.title}
      projectTitleEn={project.titleEn}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />
      <h1 className="sr-only">
        {displayTitle}
        {localizedLocation ? ` — ${localizedLocation}` : ''}
        {' — Studio Tenev'}
      </h1>

      <ProjectMobileColumns
        col1={mobileCol1}
        col2={mobileCol2}
        col3={mobileCol3}
        footer={<Footer />}
      />

      <div
        className={`hidden md:landscape:flex xl:flex w-full flex-col ${
          selectedProjects.length > 0
            ? ''
            : 'mb-[calc(3.5rem-var(--fm-1))] md:mb-[calc(4.5rem-var(--fm-1))] xl:mb-[calc(var(--work-carousel-space)-var(--fm-1))]'
        }`}
      >

        {photoSlides.length > 0 && (
          <section className="w-full">
            <ProjectMediaCarousel slides={photoSlides} title={displayTitle} />
          </section>
        )}

        <div
          id="project-metadata"
          className="w-full xl:pt-0 scroll-mt-0 xl:scroll-mt-[6rem] mb-[3.5rem] md:mb-[4.5rem] xl:mb-[var(--work-carousel-space)]"
        >
          <ProjectDetailHeaderRow project={project} />
        </div>

        {project.contentBlocks && project.contentBlocks.length > 0 ? (
          <div id="project-details" className="w-full">
            {contentSections.map((sec, secIdx) => {
              const isLastSection = secIdx === contentSections.length - 1;
              const mbClass = isLastSection
                ? ''
                : 'mb-[3.5rem] md:mb-[4.5rem] xl:mb-[var(--work-carousel-space)]';

              if (sec.type === 'news') {
                return (
                  <section key={sec.id} className={`w-full px-side-padding ${mbClass}`}>
                    <NewsList items={sec.items} initialActiveId={null} variant="project" />
                  </section>
                );
              }

              if (sec.type === 'carousel') {
                const block = sec.block;
                const blockTitle = isEn && block.titleEn ? block.titleEn : block.title;
                const blockSlides: ProjectMediaSlide[] = (block.items || [])
                  .filter((item) => !item.hideOnDesktop)
                  .map((item) => ({
                  _key: item._key || item.url || item.videoUrl,
                  url: item.url,
                  videoUrl: item.videoUrl,
                  posterUrl: item.posterUrl,
                  type: item.type,
                  alt: item.alt || blockTitle || displayTitle,
                  caption: item.caption,
                  captionEn: item.captionEn,
                  aspectRatio: item.aspectRatio || 1.4,
                  lqip: item.lqip,
                  hotspot: item.hotspot,
                  size: item.size,
                }));

                return (
                  <section key={sec.id} className={`w-full ${mbClass}`}>
                    {blockTitle && (
                      <div className="px-side-padding mb-4">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1">
                          <h2 className="md:col-span-12 xl:col-start-3 xl:col-span-8 text-[1.125rem] md:text-[1.2rem] font-normal leading-(--line-height)">
                            {renderTypography(blockTitle, isEn ? 'en-GB' : 'nb')}
                          </h2>
                        </div>
                      </div>
                    )}
                    <ProjectMediaCarousel
                      slides={blockSlides}
                      title={blockTitle || displayTitle}
                      isDrawings={Boolean(block.isDrawings)}
                      singleSlide={Boolean(block.singleSlide)}
                      isInline
                    />
                  </section>
                );
              }

              return (
                <div key={sec.id} className={`px-side-padding ${mbClass}`}>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-[3.5rem] md:gap-y-[4.5rem] xl:gap-y-[var(--work-carousel-space)]">
                    {sec.blocks.map((block) => renderGridBlock(block))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div id="project-details" className="px-side-padding">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-[3.5rem] md:gap-y-[4.5rem] xl:gap-y-[var(--work-carousel-space)]">
              {project.body ? (
                <div className="md:col-span-12 xl:col-start-3 xl:col-span-8 text-[1rem] text-black">
                  <div className="text-measure">
                    <div className="news-content !m-0 !max-w-none text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                      <PortableText
                        value={formatPortableText(project.body, isEn ? 'en-GB' : 'nb') || project.body}
                        components={portableTextComponents}
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {project.gallery && project.gallery.length > 0 && (
                <div className="md:col-span-12 xl:col-start-3 xl:col-span-8 flex flex-col gap-6">
                  {project.gallery.map((img, idx) => (
                    <div key={idx} className="flex flex-col">
                      <div
                        className="relative w-full bg-transparent"
                        style={{ aspectRatio: img.aspectRatio || 1.33 }}
                      >
                        <SanityImage
                          src={img.url}
                          alt={img.caption || img.alt || `${displayTitle} ${idx + 1}`}
                          fill
                          className="object-cover overflow-hidden"
                          sizes="(max-width: 768px) 100vw, 75vw"
                          lqip={img.lqip}
                          hotspot={img.hotspot}
                        />
                      </div>
                      {(img.caption || img.alt) && (
                        <div
                          className="mt-[var(--fm)] text-[calc(1rem-3px)] text-center leading-(--line-height)"
                          style={{ color: 'var(--secondary-color)' }}
                        >
                          {img.caption || img.alt}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {!hasExplicitNewsBlock && !autoNewsInserted && relatedNewsItems.length > 0 && (
          <section className="w-full px-side-padding mt-[3.5rem] md:mt-[4.5rem] xl:mt-[var(--work-carousel-space)]">
            <NewsList items={relatedNewsItems} initialActiveId={null} variant="project" />
          </section>
        )}

        {drawingSlides.length > 0 && (
          <section className="w-full flex flex-col mt-[3.5rem] md:mt-[4.5rem] xl:mt-[var(--work-carousel-space)]">
            <ProjectMediaCarousel slides={drawingSlides} title={displayTitle} isDrawings={true} isInline />
          </section>
        )}

        {selectedProjects.length > 0 && (
          <MoreProjectsSection projects={selectedProjects} />
        )}
      </div>
    </Layout>
  );
}
