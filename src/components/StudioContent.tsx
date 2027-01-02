'use client';

import React from 'react';
import Link from 'next/link';
import type { PortableTextBlock } from '@portabletext/types';
import SanityImage, { SanityHotspot } from '@/components/SanityImage';
import ProjectSlideshow, { SlideshowImage } from '@/components/ProjectSlideshow';
import { PortableText } from '@portabletext/react';
import { formatPortableText, portableTextComponents, renderTypography } from '@/utils/typography';
import { formatTelHref, getContentGridClassAndSizes, sanitizeHref } from '@/utils/format';
import { renderTextWithEmail } from '@/utils/renderTextWithEmail';
import { useLanguage } from '@/i18n/LanguageContext';
import type { NormalizedSiteSettings } from '@/sanity/client';

export interface StudioContentBlock {
  _key: string;
  _type:
    | 'textBlock'
    | 'imageBlock'
    | 'videoBlock'
    | 'slideshowBlock'
    | 'teamBlock'
    | 'peopleListBlock'
    | 'applicationsBlock'
    | 'contactBlock';
  disabled?: boolean;
  text?: PortableTextBlock[] | string;
  textEn?: PortableTextBlock[] | string;
  title?: string;
  titleEn?: string;
  size?: string;
  caption?: string;
  captionEn?: string;
  image?: string;
  imageAlt?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
  videoUrl?: string;
  images?: SlideshowImage[];
  members?: Array<{
    name: string;
  }>;
  items?: string[];
  memberEmails?: Array<{
    name?: string;
    email?: string;
  }>;
  studioName?: string;
  address?: string;
  email?: string;
  phone?: string;
  instagram?: string;
}

export interface StudioPageData {
  studioName?: string;
  address?: string;
  orgNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  instagram?: string;
  contentBlocks?: StudioContentBlock[];
}

interface StudioContentProps {
  studioData: StudioPageData | null;
  siteSettings: NormalizedSiteSettings | null;
}

export default function StudioContent({ studioData, siteSettings }: StudioContentProps) {
  const { locale, localePath, t } = useLanguage();
  const isEn = locale === 'en';
  const lang = isEn ? 'en-GB' : 'nb';
  const contentBlocks: StudioContentBlock[] = (studioData?.contentBlocks || []).filter(
    (b) => !b.disabled
  );

  const firstBlock = contentBlocks[0];
  const firstBlockHasHeading = Boolean(
    firstBlock &&
      firstBlock._type === 'textBlock' &&
      ((isEn && firstBlock.titleEn) || firstBlock.title)
  );

  const renderStudioContactDetails = () => {
    const sName = siteSettings?.studioName || studioData?.studioName || 'Studio Tenev';
    const addr = siteSettings?.address || studioData?.address || 'Strandgaten 86\n5004 Bergen';
    const addrLines = addr
      .split('\n')
      .map((l: string) => l.trim())
      .filter(Boolean);
    const rawOrg = siteSettings?.orgNumber || studioData?.orgNumber || '932 534 134 MVA';
    const orgLabel = isEn ? 'Org. no.' : 'Org. nr.';
    const mail = siteSettings?.contactEmail || studioData?.contactEmail || 'hello@studiotenev.com';
    const ph = siteSettings?.contactPhone || studioData?.contactPhone || '+47 950 40 910';

    return (
      <div className="border-t border-black pt-[calc(0.375rem+7px)] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
        <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
          {t('contact')}
        </h2>
        <div className="flex flex-col gap-y-[var(--fm)]">
          <div className="flex flex-col gap-0">
            <div>{renderTypography(sName, lang)}</div>
            {addrLines.map((line: string, i: number) => (
              <div key={i}>{renderTypography(line, lang)}</div>
            ))}
            <div>
              {orgLabel}{' '}
              <span className="tabular-nums whitespace-nowrap">
                {renderTypography(rawOrg, lang)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-0">
            {mail && (
              <div>
                <a
                  href={`mailto:${mail}`}
                  className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer"
                >
                  {mail}
                </a>
              </div>
            )}
            {ph && (
              <div>
                <a
                  href={formatTelHref(ph)}
                  className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer tabular-nums"
                >
                  {ph}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col mb-mobile-module-gap md:landscape:mb-42 xl:mb-42">
      {contentBlocks.length > 0 ? (
        <div className="px-side-padding pt-content-top">
          {!firstBlockHasHeading && (
            <h1 className="sr-only">
              {isEn
                ? 'Studio Tenev — Architecture Studio in Bergen, Norway'
                : 'Studio Tenev — Arkitektkontor i Bergen sentrum'}
            </h1>
          )}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-0">
            {contentBlocks.map((block, index) => {
              const prevBlock = index > 0 ? contentBlocks[index - 1] : null;
              const isPrevText =
                prevBlock &&
                (prevBlock._type === 'textBlock' ||
                  prevBlock._type === 'teamBlock' ||
                  prevBlock._type === 'peopleListBlock' ||
                  prevBlock._type === 'applicationsBlock' ||
                  prevBlock._type === 'contactBlock');

              /* Tekstblokk */
              if (block._type === 'textBlock') {
                const isIntroBlock = index === 0;
                const displayText = isEn && block.textEn ? block.textEn : block.text;
                const displayTitle = isEn && block.titleEn ? block.titleEn : block.title;
                const topMarginClass = isIntroBlock
                  ? 'mt-0'
                  : isPrevText
                  ? 'mt-[calc(3.5*var(--fm))]'
                  : 'mt-[calc(2*var(--fm))]';

                const HeadingTag = isIntroBlock ? 'h1' : 'h2';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div
                      className={`text-measure ${!isIntroBlock ? 'border-t border-black pt-[calc(0.375rem+7px)]' : ''}`}
                      lang={lang}
                    >
                      {displayTitle && (
                        <HeadingTag className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                          {renderTypography(displayTitle, lang)}
                        </HeadingTag>
                      )}
                      {Array.isArray(displayText) && (
                        <div
                          className="news-content !m-0 !max-w-none text-[1.125rem] md:text-[1.2rem] leading-(--line-height)"
                          lang={lang}
                        >
                          <PortableText
                            value={formatPortableText(displayText, lang) || displayText}
                            components={portableTextComponents}
                          />
                        </div>
                      )}
                      {isIntroBlock && (
                        <div className="mt-[calc(2*var(--fm))] flex justify-start items-baseline gap-x-[2em] w-full !indent-0 [text-indent:0] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                          <div>
                            <Link
                              href={localePath('/tjenester')}
                              className="underline underline-offset-4 decoration-1 cursor-pointer inline-block"
                            >
                              {t('ourServices')}
                            </Link>
                          </div>
                          <div>
                            <Link
                              href={localePath('/kontakt')}
                              className="underline underline-offset-4 decoration-1 cursor-pointer inline-block"
                            >
                              {t('bookConsultation')}
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              /* Bildeblokk (låst til samme bredde som teksten) */
              if (block._type === 'imageBlock' && block.image) {
                const displayCaption = isEn && block.captionEn ? block.captionEn : block.caption;
                const altText =
                  block.imageAlt ||
                  displayCaption ||
                  (isEn ? 'Studio Tenev Bergen office' : 'Studio Tenev arkitektkontor i Bergen');
                const topMarginClass = index === 0 ? 'mt-0' : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure group">
                      <div
                        className="relative w-full bg-transparent"
                        style={{ aspectRatio: block.imageAspectRatio || 1.33 }}
                      >
                        <SanityImage
                          src={block.image}
                          alt={altText}
                          fill
                          lqip={block.imageLqip}
                          hotspot={block.imageHotspot}
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 920px"
                        />
                      </div>
                      {displayCaption && (
                        <div
                          className="mt-[var(--fm)] text-[calc(1rem-3px)] text-center leading-(--line-height)"
                          style={{ color: 'var(--secondary-color)' }}
                        >
                          {renderTypography(displayCaption, lang)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              /* Videoblokk (låst til samme bredde som teksten) */
              if (block._type === 'videoBlock' && block.videoUrl) {
                const displayCaption = isEn && block.captionEn ? block.captionEn : block.caption;
                const topMarginClass = index === 0 ? 'mt-0' : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure group">
                      <div className="relative w-full bg-transparent aspect-video">
                        <video
                          src={block.videoUrl}
                          width={1280}
                          height={720}
                          preload="metadata"
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover overflow-hidden"
                        />
                      </div>
                      {displayCaption && (
                        <div
                          className="mt-[var(--fm)] text-[calc(1rem-3px)] text-center leading-(--line-height)"
                          style={{ color: 'var(--secondary-color)' }}
                        >
                          {renderTypography(displayCaption, lang)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              /* Slideshowblokk */
              if (block._type === 'slideshowBlock' && block.images && block.images.length > 0) {
                const { gridClass } = getContentGridClassAndSizes(block.size);
                const displayTitle = isEn && block.titleEn ? block.titleEn : block.title;
                const topMarginClass = index === 0 ? 'mt-0' : 'mt-[calc(2*var(--fm))]';
                return (
                  <div key={block._key} className={`${gridClass} ${topMarginClass}`}>
                    <ProjectSlideshow
                      images={block.images}
                      title={displayTitle}
                      size={block.size || 'medium'}
                    />
                  </div>
                );
              }

              /* Ansatte / Teamblokk */
              if (block._type === 'teamBlock') {
                const names: string[] =
                  block.items && block.items.length > 0
                    ? block.items
                    : (block.members || []).map((m) => m.name).filter(Boolean);
                if (names.length === 0) return null;
                const rawNoTitle =
                  block.title && block.title.toLowerCase() !== 'people' ? block.title : t('team');
                const displayTitle = isEn ? block.titleEn || 'People' : rawNoTitle;
                const topMarginClass =
                  index === 0
                    ? 'mt-0'
                    : isPrevText
                    ? 'mt-[calc(3.5*var(--fm))]'
                    : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure border-t border-black pt-[calc(0.375rem+7px)] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                      <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                        {displayTitle}
                      </h2>
                      <ul className="flex flex-col">
                        {names.map((name, i) => {
                          const normalizedName = name.trim().toLowerCase();
                          const matchedEmail = (block.memberEmails || [])
                            .find(
                              (entry) =>
                                entry?.name?.trim().toLowerCase() === normalizedName &&
                                Boolean(entry?.email?.trim())
                            )
                            ?.email?.trim();

                          return (
                            <li
                              key={i}
                              className="flex flex-wrap items-baseline justify-between gap-x-4"
                            >
                              <span>{name}</span>
                              {matchedEmail && (
                                <a
                                  href={`mailto:${matchedEmail}`}
                                  className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer"
                                >
                                  {matchedEmail}
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                );
              }

              /* Tidligere ansatte / Personliste */
              if (block._type === 'peopleListBlock' && block.items && block.items.length > 0) {
                const rawNoTitle =
                  block.title && block.title.toLowerCase() !== 'former employees'
                    ? block.title
                    : t('previousTeam');
                const displayTitle = isEn ? block.titleEn || 'Former Employees' : rawNoTitle;
                const topMarginClass = index === 0 ? 'mt-0' : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                      <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                        {displayTitle}
                      </h2>
                      <ul className="flex flex-col">
                        {block.items.map((item, i) => (
                          <li key={i}>{renderTypography(item, lang)}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              }

              /* Søknadsblokk */
              if (block._type === 'applicationsBlock' && (block.text || block.textEn)) {
                const displayTitle =
                  isEn && block.titleEn ? block.titleEn : block.title || t('applications');
                const displayText = isEn && block.textEn ? block.textEn : block.text;
                const topMarginClass = index === 0 ? 'mt-0' : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                      <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                        {displayTitle}
                      </h2>
                      <p className="whitespace-pre-wrap">
                        {renderTextWithEmail(typeof displayText === 'string' ? displayText : '', lang)}
                      </p>
                    </div>
                  </div>
                );
              }

              /* Kontaktblokk */
              if (block._type === 'contactBlock') {
                const sName =
                  block.studioName ||
                  siteSettings?.studioName ||
                  studioData?.studioName ||
                  'Studio Tenev';
                const addr = block.address || siteSettings?.address || studioData?.address;
                const mail = block.email || siteSettings?.contactEmail || studioData?.contactEmail;
                const ph = block.phone || siteSettings?.contactPhone || studioData?.contactPhone;
                const insta = block.instagram || siteSettings?.instagram || studioData?.instagram;
                const displayTitle =
                  isEn && block.titleEn ? block.titleEn : block.title || t('contact');
                const topMarginClass =
                  index === 0
                    ? 'mt-0'
                    : isPrevText
                    ? 'mt-[calc(3.5*var(--fm))]'
                    : 'mt-[calc(2*var(--fm))]';

                return (
                  <div
                    key={block._key}
                    className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${topMarginClass}`}
                  >
                    <div className="text-measure border-t border-black pt-[calc(0.375rem+7px)] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                      <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                        {displayTitle}
                      </h2>
                      <div className="flex flex-col gap-y-[var(--fm)]">
                        <div className="flex flex-col gap-0">
                          <div>{sName}</div>
                          {addr && <div className="whitespace-pre-wrap">{addr}</div>}
                        </div>
                        <div className="flex flex-col gap-0">
                          {mail && (
                            <div>
                              <a
                                href={`mailto:${mail}`}
                                className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer"
                              >
                                {mail}
                              </a>
                            </div>
                          )}
                          {ph && (
                            <div>
                              <a
                                href={formatTelHref(ph)}
                                className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer tabular-nums"
                              >
                                {ph}
                              </a>
                            </div>
                          )}
                        </div>
                        {insta && sanitizeHref(insta) && (
                          <div>
                            <a
                              href={sanitizeHref(insta)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline underline-offset-4 decoration-1 whitespace-nowrap cursor-pointer"
                            >
                              Instagram
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return null;
            })}
            {!contentBlocks.some((b) => b._type === 'contactBlock') &&
              (() => {
                const lastBlock = contentBlocks[contentBlocks.length - 1];
                const isLastText =
                  lastBlock &&
                  (lastBlock._type === 'textBlock' ||
                    lastBlock._type === 'teamBlock' ||
                    lastBlock._type === 'peopleListBlock' ||
                    lastBlock._type === 'applicationsBlock');
                const contactMargin = isLastText
                  ? 'mt-[calc(3.5*var(--fm))]'
                  : 'mt-[calc(2*var(--fm))]';

                return (
                  <div className={`md:col-span-12 xl:col-start-3 xl:col-span-8 ${contactMargin}`}>
                    <div className="text-measure">{renderStudioContactDetails()}</div>
                  </div>
                );
              })()}
          </div>
        </div>
      ) : (
        /* Fallback-layout i 12-kolonne grid */
        <div className="px-side-padding pt-content-top">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-0">
            <div className="md:col-span-12 xl:col-start-3 xl:col-span-8">
              <div className="text-measure flex flex-col text-black text-[1.125rem] md:text-[1.2rem] leading-(--line-height) hyphens-none">
                <div>
                  <h1 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                    {isEn ? 'Studio Tenev — Architects Bergen' : 'Studio Tenev — Arkitekt Bergen'}
                  </h1>
                  <p>
                    {isEn
                      ? 'Studio Tenev is an architecture practice established in 2024 by Daniel Tenev, based in the heart of Bergen, Norway. We work on a wide range of projects, from interior architecture and renovation to new construction, private houses, cabins, office buildings, and public and cultural spaces.'
                      : 'Studio Tenev er et arkitektkontor etablert i 2024 av Daniel Tenev, med base i hjertet av Bergen sentrum. Vi arbeider med et bredt spekter av prosjekter, fra interiørarkitektur og rehabilitering til nybygg, eneboliger, hytter, kontorbygg og offentlige og kulturelle bygg.'}
                  </p>
                  <div className="mt-[calc(2*var(--fm))] flex justify-start items-baseline gap-x-[2em] w-full !indent-0 [text-indent:0] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                    <div>
                      <Link
                        href={localePath('/tjenester')}
                        className="underline underline-offset-4 decoration-1 cursor-pointer inline-block"
                      >
                        {t('ourServices')}
                      </Link>
                    </div>
                    <div>
                      <Link
                        href={localePath('/kontakt')}
                        className="underline underline-offset-4 decoration-1 cursor-pointer inline-block"
                      >
                        {t('bookConsultation')}
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="mt-[calc(3.5*var(--fm))]">{renderStudioContactDetails()}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
