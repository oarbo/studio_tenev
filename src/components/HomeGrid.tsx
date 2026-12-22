'use client';

import React from 'react';
import type { TypedObject } from '@portabletext/types';
import SanityImage, { SanityHotspot } from './SanityImage';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';
import { withSanityImageParams } from '@/utils/sanityImage';

export interface GridItemRef {
  _id: string;
  _type: 'project' | 'news';
  title: string;
  titleEn?: string;
  tag?: string;
  date?: string;
  slug?: string;
  summary?: string;
  summaryEn?: string;
  link?: string;
  image?: {
    url: string;
    alt?: string;
    aspectRatio: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  };
  mobileImage?: {
    url: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  } | null;
  videoUrl?: string;
  body?: TypedObject | TypedObject[];
  gallery?: { url: string; alt?: string }[];
  buildYear?: number;
  location?: string;
  status?: string;
  client?: string;
  contractor?: string;
  size?: { value: number; unit: string };
  coverImage?: string;
  disableLink?: boolean;
  linkTarget?: {
    _id: string;
    _type: 'project' | 'news';
    slug?: string;
  } | null;
}

export default function HomeGrid({ items }: { items: GridItemRef[] }) {
  const { locale, localePath, translateTag } = useLanguage();

  if (!items || items.length === 0) return null;

  const getGridClasses = (index: number, aspectRatio: number) => {
    const p = index % 6;
    const isPortrait = aspectRatio < 1;

    switch (p) {
      case 0:
        return isPortrait
          ? 'col-span-1 md:col-span-6 md:col-start-4'
          : 'col-span-1 md:col-span-8 md:col-start-3';
      case 1:
        return 'col-span-1 md:col-span-5 md:col-start-1 md:mt-12';
      case 2:
        return 'col-span-1 md:col-span-5 md:col-start-8 md:mt-[15vw]';
      case 3:
        return isPortrait
          ? 'col-span-1 md:col-span-4 md:col-start-5'
          : 'col-span-1 md:col-span-8 md:col-start-3';
      case 4:
        return 'col-span-1 md:col-span-5 md:col-start-2 md:mt-[12vw]';
      case 5:
        return 'col-span-1 md:col-span-4 md:col-start-9 md:mt-12';
      default:
        return 'col-span-1 md:col-span-12';
    }
  };

  return (
    <ol className="grid grid-cols-1 md:grid-cols-12 md:gap-x-fm-1 gap-y-mobile-module-gap md:gap-y-32 w-full px-side-padding pt-0 md:pt-12">
      {items.map((item, index) => {
        if (!item) return null;

        let href = '';
        let isExternal = false;
        const isClickable = !item.disableLink;

        if (isClickable) {
          if (item.linkTarget?._id) {
            if (item.linkTarget._type === 'project') {
              href = item.linkTarget.slug
                ? localePath(`/work/${item.linkTarget.slug}`)
                : localePath(`/work#project-${item.linkTarget._id}`);
            } else {
              href = localePath(`/news#news-${item.linkTarget._id}`);
            }
          } else if (item._type === 'project') {
            href = item.slug
              ? localePath(`/work/${item.slug}`)
              : localePath(`/work#project-${item._id}`);
          } else if (item.link) {
            href = item.link.startsWith('http') ? item.link : localePath(item.link);
            isExternal = item.link.startsWith('http');
          } else {
            href = localePath(`/news#news-${item._id}`);
          }
        }

        const displayTitle = locale === 'en' && item.titleEn ? item.titleEn : item.title;
        const aspectRatio = item.image?.aspectRatio || (item.videoUrl ? 1.77 : 1);
        const imgWidth = 800;
        const imgHeight = Math.round(imgWidth / aspectRatio);
        const gridClass = getGridClasses(index, aspectRatio);
        const isFirstItem = index === 0;
        const posterUrl = item.image?.url
          ? withSanityImageParams(item.image.url, { w: 1200, auto: 'format', q: 75 })
          : undefined;
        const altText = item.image?.alt || displayTitle;

        const innerWrapperClass = 'block w-full group/link focus:outline-none';
        return (
          <li key={item._id || index} className={`${gridClass} block`}>
            <figure className="block w-full">
              <Link
                href={href || '#'}
                prefetch={isClickable && !isExternal}
                aria-disabled={!isClickable || undefined}
                tabIndex={isClickable ? undefined : -1}
                onClick={isClickable ? undefined : (e) => e.preventDefault()}
                className={`${innerWrapperClass} ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
                target={isClickable && isExternal ? '_blank' : undefined}
                rel={isClickable && isExternal ? 'noopener noreferrer' : undefined}
              >
                {/* Ett enkelt responsivt media-element (unngår dobbel videonedlasting) */}
                {item.videoUrl ? (
                  <div className="relative w-full md:w-auto md:inline-block max-w-full overflow-hidden">
                    <video
                      src={item.videoUrl}
                      poster={posterUrl}
                      preload={isFirstItem ? 'auto' : 'metadata'}
                      autoPlay
                      muted
                      loop
                      playsInline
                      aria-label={displayTitle}
                      className="block w-full md:w-auto max-w-full h-auto md:max-h-[70vh] md:object-contain"
                    >
                      <track kind="captions" />
                    </video>
                  </div>
                ) : item.image?.url ? (
                  item.mobileImage?.url && item.mobileImage.url !== item.image.url ? (
                    <>
                      <div
                        className="md:hidden relative w-full overflow-hidden bg-transparent"
                        style={{ aspectRatio: item.mobileImage.aspectRatio || 0.75 }}
                      >
                        <SanityImage
                          src={item.mobileImage.url}
                          alt={item.mobileImage.alt || altText}
                          width={imgWidth}
                          height={Math.round(imgWidth / (item.mobileImage.aspectRatio || 0.75))}
                          lqip={item.mobileImage.lqip}
                          hotspot={item.mobileImage.hotspot}
                          loading={isFirstItem ? 'eager' : 'lazy'}
                          fetchPriority={isFirstItem ? 'high' : undefined}
                          className="absolute inset-0 w-full h-full object-cover"
                          sizes="100vw"
                        />
                      </div>
                      <div
                        className="hidden md:block relative w-full overflow-hidden bg-transparent"
                        style={{ aspectRatio }}
                      >
                        <SanityImage
                          src={item.image.url}
                          alt={altText}
                          width={imgWidth}
                          height={imgHeight}
                          lqip={item.image.lqip}
                          hotspot={item.image.hotspot}
                          loading={isFirstItem ? 'eager' : 'lazy'}
                          fetchPriority={isFirstItem ? 'high' : undefined}
                          className="absolute inset-0 w-full h-full object-cover"
                          sizes="60vw"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="relative w-full overflow-hidden bg-transparent" style={{ aspectRatio }}>
                      <SanityImage
                        src={item.image.url}
                        alt={altText}
                        width={imgWidth}
                        height={imgHeight}
                        lqip={item.image.lqip}
                        hotspot={item.image.hotspot}
                        loading={isFirstItem ? 'eager' : 'lazy'}
                        fetchPriority={isFirstItem ? 'high' : undefined}
                        className="absolute inset-0 w-full h-full object-cover"
                        sizes="(max-width: 768px) 100vw, 60vw"
                      />
                    </div>
                  )
                ) : null}

                {/* Text Layer (Below Image) */}
                <div className="mt-4 flex flex-col items-start justify-start w-full">
                  <div className="text-[calc(1rem-3px)] leading-(--line-height) text-black mb-1 flex flex-row flex-wrap gap-x-4">
                    <span>
                      {item._type === 'news'
                        ? item.tag
                          ? translateTag(item.tag)
                          : locale === 'en'
                          ? 'News'
                          : 'Nyhet'
                        : locale === 'en'
                        ? 'Project'
                        : 'Prosjekt'}
                    </span>
                    {item._type === 'news' && item.date && (
                      <span>
                        {new Date(item.date).toLocaleDateString(
                          locale === 'en' ? 'en-GB' : 'no-NO',
                          {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          }
                        )}
                      </span>
                    )}
                  </div>

                  <h2 className="m-0 text-[1.125rem] md:text-[1.33rem] leading-tight text-black font-normal">
                    {renderTypography(displayTitle, locale === 'en' ? 'en-GB' : 'nb')}
                  </h2>
                </div>
              </Link>
            </figure>
          </li>
        );
      })}
    </ol>
  );
}
