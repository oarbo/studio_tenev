'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import SanityImage from './SanityImage';
import { ProjectCarouselItem } from './ProjectCarousel';
import { useLanguage } from '@/i18n/LanguageContext';
import { useWorkCategory } from '@/context/WorkCategoryContext';
import { renderTypography } from '@/utils/typography';

interface WorkMobileFeedProps {
  items: ProjectCarouselItem[];
}

/**
 * Mobilvisning (< 768px) for prosjekter på /work:
 * Viser prosjektene vertikalt over hverandre i samme rytme som forsiden,
 * med kun prosjekttittel som caption under hvert bilde.
 */
export default function WorkMobileFeed({ items }: WorkMobileFeedProps) {
  const { locale, localePath } = useLanguage();
  const { activeCategory } = useWorkCategory();

  const filteredItems = useMemo(() => {
    const byCat =
      activeCategory === 'all'
        ? items
        : items.filter((item) => item.category?.toLowerCase() === activeCategory.toLowerCase());
    return byCat.filter((item) => Boolean(item.mobileImage?.url || item.coverImage || item.image?.url));
  }, [items, activeCategory]);

  if (filteredItems.length === 0) {
    return null;
  }

  return (
    <ol className="grid grid-cols-1 gap-y-mobile-module-gap w-full px-side-padding pt-[4.25rem]">
      {filteredItems.map((item, index) => {
        const displayTitle = locale === 'en' && item.titleEn ? item.titleEn : item.title;
        const href =
          item.hasProjectPage !== false && item.slug
            ? localePath(`/work/${item.slug}`)
            : localePath(`/work#project-${item._id}`);

        const useMobileImg = Boolean(item.mobileImage?.url);
        const imgUrl = item.mobileImage?.url || item.coverImage || item.image?.url || '';
        const altText =
          (useMobileImg ? item.mobileImage?.alt : undefined) ||
          item.coverImageAlt ||
          displayTitle;
        const aspectRatio =
          (useMobileImg ? item.mobileImage?.aspectRatio : undefined) ||
          item.image?.aspectRatio ||
          0.75;
        const lqip = useMobileImg ? item.mobileImage?.lqip : item.image?.lqip;
        const hotspot = useMobileImg ? item.mobileImage?.hotspot : item.image?.hotspot;

        const imgWidth = 800;
        const imgHeight = Math.round(imgWidth / aspectRatio);
        const isTopItem = index < 2;

        return (
          <li key={item._id} className="block">
            <figure className="block w-full">
              <Link
                href={href}
                prefetch={true}
                className="block w-full focus:outline-none cursor-pointer"
              >
                <div
                  className="relative w-full overflow-hidden bg-transparent"
                  style={{ aspectRatio }}
                >
                  <SanityImage
                    src={imgUrl}
                    alt={altText}
                    width={imgWidth}
                    height={imgHeight}
                    lqip={lqip}
                    hotspot={hotspot}
                    loading={isTopItem ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    quality={85}
                    className="absolute inset-0 w-full h-full object-cover"
                    sizes="100vw"
                  />
                </div>

                <figcaption className="mt-4 text-[1.125rem] leading-tight text-black font-normal">
                  {renderTypography(displayTitle, locale === 'en' ? 'en-GB' : 'nb')}
                </figcaption>
              </Link>
            </figure>
          </li>
        );
      })}
    </ol>
  );
}
