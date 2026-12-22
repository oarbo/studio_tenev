'use client';

import React from 'react';
import Link from 'next/link';
import SanityImage, { SanityHotspot } from '@/components/SanityImage';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';

export interface RelatedProjectItem {
  _id: string;
  title: string;
  titleEn?: string;
  slug: string;
  coverImage?: string;
  coverImageLqip?: string;
  coverImageAspectRatio?: number;
  coverImageHotspot?: SanityHotspot;
}

interface MoreProjectsSectionProps {
  projects: RelatedProjectItem[];
}

export default function MoreProjectsSection({
  projects,
}: MoreProjectsSectionProps) {
  const { locale, localePath, t } = useLanguage();

  if (!projects || projects.length === 0) return null;

  return (
    <section className="w-full bg-white text-black mt-[3.5rem] md:mt-[4.5rem] xl:mt-[var(--work-carousel-space)] pb-[calc(3.5rem-var(--fm-1))] md:pb-[calc(4.5rem-var(--fm-1))] xl:pb-[calc(var(--work-carousel-space)-var(--fm-1))]">
      <div className="px-side-padding">
        <div className="w-full flex flex-col gap-6">
          <h2 className="text-[1.125rem] md:text-[1rem] font-normal leading-tight text-black">
            {t('relatedProjects')}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-x-[calc(var(--fm-1)+0.5rem)] md:gap-x-[calc(var(--fm-1)+0.75rem)] xl:gap-x-[calc(var(--fm-1)+0.9vw)] gap-y-8">
            {projects.map((p, index) => {
              const title = locale === 'en' && p.titleEn ? p.titleEn : p.title;
              const visibilityClass = index >= 4 ? 'flex md:hidden xl:flex' : 'flex';

              return (
                <Link
                  key={p._id}
                  href={localePath(`/work/${p.slug}`)}
                  prefetch={true}
                  className={`${visibilityClass} flex-col gap-2 group`}
                >
                  <div className="relative w-full aspect-4/3 bg-transparent overflow-hidden">
                    {p.coverImage ? (
                      <SanityImage
                        src={p.coverImage}
                        alt={title}
                        fill
                        lqip={p.coverImageLqip}
                        hotspot={p.coverImageHotspot}
                        className="object-cover grayscale group-hover:grayscale-0 group-focus-visible:grayscale-0 transition-[filter] duration-[350ms] ease-out motion-reduce:transition-none"
                        sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 16vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-transparent" />
                    )}
                  </div>
                  <div className="text-[calc(0.8125rem+1px)] sm:text-[calc(0.875rem+1px)] md:text-[0.875rem] xl:text-[0.8125rem] leading-tight text-black group-hover:opacity-70 transition-opacity duration-150">
                    {renderTypography(title, locale === 'en' ? 'en-GB' : 'nb')}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
