'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SanityImage, { SanityHotspot } from './SanityImage';
import { formatTypography, renderTypography, formatYearRange } from '@/utils/typography';
import { useLanguage } from '@/i18n/LanguageContext';

export interface ProjectListItem {
  _id: string;
  title: string;
  titleEn?: string;
  slug?: string;
  category?: string;
  startYear?: number;
  completionYear?: number;
  buildYear?: number | string;
  location?: string;
  type?: string | string[];
  use?: string | string[];
  status?: string;
  statusEn?: string;
  tags?: string[];
  coverImage?: string;
  coverImageLqip?: string;
  coverImageHotspot?: SanityHotspot;
  coverImageAspectRatio?: number;
  coverImageAlt?: string;
  mobileCoverImage?: {
    url: string;
    alt?: string;
    aspectRatio?: number;
    lqip?: string;
    hotspot?: SanityHotspot;
  };
  summary?: string;
  summaryEn?: string;
  body?: React.ReactNode;
  bodyEn?: React.ReactNode;
  hasProjectPage?: boolean;
  client?: string;
  contractor?: string;
  photographer?: string;
  team?: string[];
  size?: { value: number; unit: string };
}

export interface ProjectListProps {
  items: ProjectListItem[];
  sortBy?: string | null;
  sortDir?: 'asc' | 'desc';
  onSort?: (option: string) => void;
  selectedTags?: string[];
  onToggleTag?: (tag: string) => void;
}

export const getProjectTags = (item: Pick<ProjectListItem, 'type' | 'use'>): string[] => {
  const raw = [
    ...(Array.isArray(item.type) ? item.type : item.type ? [item.type] : []),
    ...(Array.isArray(item.use) ? item.use : item.use ? [item.use] : []),
  ];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    for (const part of entry.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const lower = trimmed.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(trimmed);
      }
    }
  }

  return result;
};

function ClampedText({
  text,
  maxLines = 6,
  className,
}: {
  text: string;
  maxLines?: number;
  className?: string;
}) {
  const containerRef = React.useRef<HTMLParagraphElement>(null);
  const [displayText, setDisplayText] = React.useState(text);
  const { locale } = useLanguage();

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || !text) {
      setDisplayText(text);
      return;
    }

    const compute = () => {
      const width = el.getBoundingClientRect().width;
      if (!width) return;

      const cs = window.getComputedStyle(el);
      const probe = document.createElement('p');
      probe.style.position = 'fixed';
      probe.style.top = '-99999px';
      probe.style.left = '-99999px';
      probe.style.visibility = 'hidden';
      probe.style.pointerEvents = 'none';
      probe.style.margin = '0';
      probe.style.width = `${width}px`;
      probe.style.boxSizing = cs.boxSizing;
      probe.style.padding = cs.padding;
      probe.style.fontFamily = cs.fontFamily;
      probe.style.fontSize = cs.fontSize;
      probe.style.fontWeight = cs.fontWeight;
      probe.style.fontStyle = cs.fontStyle;
      probe.style.lineHeight = cs.lineHeight;
      probe.style.letterSpacing = cs.letterSpacing;
      probe.style.wordSpacing = cs.wordSpacing;
      probe.style.whiteSpace = cs.whiteSpace;
      probe.style.wordBreak = cs.wordBreak;
      probe.style.overflowWrap = cs.overflowWrap;
      probe.style.hyphens = cs.hyphens;
      probe.lang = el.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || '';

      document.body.appendChild(probe);
      try {
        // 1. Measure true single line height
        probe.textContent = '\u00A0';
        const singleLineHeight = probe.scrollHeight || 24;
        // Allow up to maxLines (e.g. 6 lines), but strictly not an extra 7th line
        const maxAllowedHeight = Math.floor(singleLineHeight * maxLines) + 2;

        // 2. Render full text in offscreen probe to check if it fits within maxLines
        probe.textContent = text;
        if (probe.scrollHeight <= maxAllowedHeight) {
          setDisplayText(text);
          return;
        }

        // 3. Overflows maxLines: binary search for max words that fit with non-breaking ellipsis "\u00A0…"
        const words = text.split(/\s+/).filter(Boolean);
        let low = 0;
        let high = words.length;
        let best = 0;

        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          probe.textContent = words.slice(0, mid).join(' ') + '\u00A0…';
          if (probe.scrollHeight <= maxAllowedHeight) {
            best = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }

        if (best > 0 && best < words.length) {
          const candidateWords = words.slice(0, best);
          candidateWords[candidateWords.length - 1] = candidateWords[candidateWords.length - 1].replace(/[,.;:–—\s]+$/, '');
          let candidateText = candidateWords.join(' ') + '\u00A0…';
          probe.textContent = candidateText;

          // Verify and pull back word if ellipsis causes it to spill onto line 7
          while (candidateWords.length > 1 && probe.scrollHeight > maxAllowedHeight) {
            candidateWords.pop();
            candidateWords[candidateWords.length - 1] = candidateWords[candidateWords.length - 1].replace(/[,.;:–—\s]+$/, '');
            candidateText = candidateWords.join(' ') + '\u00A0…';
            probe.textContent = candidateText;
          }

          setDisplayText(candidateText);
        } else {
          setDisplayText(text);
        }
      } finally {
        probe.remove();
      }
    };

    compute();

    const ro = new ResizeObserver(() => {
      compute();
    });
    ro.observe(el);

    return () => ro.disconnect();
  }, [text, maxLines]);

  return (
    <p
      ref={containerRef}
      className={`line-clamp-6 ${className || ''}`}
      style={{
        display: '-webkit-box',
        WebkitLineClamp: maxLines,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}
    >
      {renderTypography(displayText, locale === 'en' ? 'en-GB' : 'nb')}
    </p>
  );
}

function OverflowMarquee({
  children,
  title,
  className = '',
}: {
  children: React.ReactNode;
  title?: string;
  className?: string;
}) {
  const outerRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLSpanElement>(null);
  const animRef = React.useRef<Animation | null>(null);

  const handleMouseEnter = () => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const overflow = inner.scrollWidth - outer.clientWidth;
    if (overflow <= 2 || typeof inner.animate !== 'function') return;

    animRef.current?.cancel();
    inner.style.maxWidth = 'none';
    const travel = Math.ceil(overflow + 8);
    const moveMs = Math.min(4000, Math.max(1200, travel * 22));
    const totalMs = moveMs * 2 + 1000;
    const p1 = moveMs / totalMs;
    const p2 = (moveMs + 700) / totalMs;

    animRef.current = inner.animate(
      [
        { transform: 'translate3d(0px, 0, 0)', offset: 0 },
        { transform: `translate3d(-${travel}px, 0, 0)`, offset: p1 },
        { transform: `translate3d(-${travel}px, 0, 0)`, offset: p2 },
        { transform: 'translate3d(0px, 0, 0)', offset: 1 },
      ],
      { duration: totalMs, easing: 'linear', fill: 'none' }
    );
    animRef.current.onfinish = () => {
      if (innerRef.current) innerRef.current.style.maxWidth = '';
      animRef.current = null;
    };
  };

  const handleMouseLeave = () => {
    animRef.current?.cancel();
    animRef.current = null;
    if (innerRef.current) innerRef.current.style.maxWidth = '';
  };

  React.useEffect(() => {
    return () => {
      animRef.current?.cancel();
      animRef.current = null;
    };
  }, []);

  return (
    <div
      ref={outerRef}
      title={title}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`min-w-0 overflow-hidden whitespace-nowrap ${className}`}
    >
      <span
        ref={innerRef}
        className="inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-bottom"
      >
        {children}
      </span>
    </div>
  );
}

export const isProjectExpandable = (
  item: Pick<ProjectListItem, 'coverImage' | 'summary' | 'body'>
): boolean => {
  return Boolean(
    item.coverImage ||
    (typeof item.summary === 'string' && item.summary.trim().length > 0) ||
    item.body
  );
};

export default function ProjectList({
  items,
  sortBy,
  sortDir,
  onSort,
  selectedTags = [],
  onToggleTag,
}: ProjectListProps) {
  const { locale, localePath, t, translateStatus, translateTag } = useLanguage();
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#project-')) {
        const targetId = hash.replace('#project-', '');
        const targetItem = items.find((it) => it._id === targetId);
        if (targetItem && isProjectExpandable(targetItem)) {
          setActiveId(targetId);
          setTimeout(() => {
            const el = document.getElementById(`project-${targetId}`);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 150);
        }
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [items]);

  const toggleItem = (id: string) => {
    const targetItem = items.find((it) => it._id === id);
    if (!targetItem || !isProjectExpandable(targetItem)) return;
    setActiveId((prev) => {
      const nextId = prev === id ? null : id;
      if (nextId && typeof window !== 'undefined' && window.innerWidth < 768) {
        setTimeout(() => {
          const el = document.getElementById(`project-${id}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 120);
      }
      return nextId;
    });
  };

  const formatDateRange = (item: ProjectListItem) => {
    return formatYearRange(item.startYear, item.completionYear, item.buildYear);
  };

  const renderSortHeader = (
    label: string, 
    sortKey: string, 
    colSpan: string, 
    mobileHidden: boolean = false
  ) => {
    const isActive = sortBy === sortKey;
    const isDate = sortKey === 'date';
    
    // Dersom colSpan spesifiserer egen responsiv synlighet (f.eks. 'hidden xl:flex ...'),
    // respekterer vi det i stedet for standard fallback.
    const hasCustomDisplay = /(?:^|\s)(?:hidden|flex|block|grid|inline)/.test(colSpan);
    const displayClass = hasCustomDisplay
      ? colSpan
      : `${colSpan} ${mobileHidden ? 'hidden md:flex' : 'flex'}`;
    
    return (
      <button 
        type="button"
        onClick={() => onSort && onSort(sortKey)}
        className={`${displayClass} items-center ${
          isDate 
            ? 'justify-end md:justify-end xl:justify-between text-right md:text-right xl:text-left' 
            : 'justify-start md:justify-between text-left'
        } hover:opacity-70 transition-opacity cursor-pointer font-normal`}
      >
        {/* Tablet-visning for Year: pil foran teksten (1em for tablet, ingen pil på mobil) */}
        {isActive && isDate && (
          <span className="hidden md:inline-flex xl:hidden flex-shrink-0 opacity-50 relative top-[2px] mr-[1em]">
            {sortDir === 'asc' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            )}
          </span>
        )}

        <span>{label}</span>

        {/* Tablet-visning for andre kolonner enn Year (Name, etc.): pil på høyre ytterkant av kolonnen (ingen pil på mobil) */}
        {isActive && !isDate && (
          <span className="hidden md:inline-flex xl:hidden flex-shrink-0 opacity-50 relative top-[2px]">
            {sortDir === 'asc' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            )}
          </span>
        )}

        {/* Desktopvisning (>= 1280px): opprinnelig pil på høyre ytterkant av kolonnen */}
        {isActive && (
          <span className="hidden xl:inline-flex flex-shrink-0 opacity-50 relative top-[2px]">
            {sortDir === 'asc' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            )}
          </span>
        )}
      </button>
    );
  };

  const renderTagList = (tags: string[]) => {
    if (tags.length === 0) return null;
    return tags.map((tag, idx) => {
      const isTagActive = selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase());
      const translated = translateTag(tag);
      return (
        <React.Fragment key={tag}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTag?.(tag);
            }}
            title={isTagActive ? `${t('removeFilter')}: ${translated}` : `${t('filterOn')} ${translated}`}
            className={`inline text-left cursor-pointer hover:underline underline-offset-4 decoration-1 transition-opacity ${
              isTagActive ? 'underline' : ''
            }`}
          >
            {translated}
          </button>
          {idx < tags.length - 1 ? ', ' : ''}
        </React.Fragment>
      );
    });
  };

  const listContainerClass =
    'col-span-2 md:col-span-12 xl:col-start-2 xl:col-span-10 2xl:col-start-3 2xl:col-span-8';
  const listColumnsGridClass =
    'md:grid md:grid-cols-12 xl:grid-cols-[minmax(0,2.6fr)_minmax(0,2.15fr)_minmax(0,1.15fr)_minmax(0,0.9fr)_minmax(0,1.6fr)] gap-x-fm-1';

  return (
    <div className="w-full flex flex-col">
      <div className="w-full px-side-padding">
        
        {/* Header Wrapper: relative so the filter bar sits in the whitespace above without shifting the list */}
        <div className="relative">
          {/* Active Filter Bar (anchored above the Type column on desktop so the table never jumps) */}
          <div
            aria-hidden={selectedTags.length === 0}
            className={`
              absolute bottom-full left-0 right-0 pb-2
              grid grid-cols-2 md:grid-cols-12 gap-x-fm-1 text-[1.125rem] md:text-[calc(1rem-3px)] text-black
              transition-opacity duration-150
              ${selectedTags.length > 0 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
            `}
          >
            <div className={`${listContainerClass} grid grid-cols-2 ${listColumnsGridClass}`}>
              <div className="col-span-2 md:col-start-6 md:col-span-7 xl:col-start-2 xl:col-span-4 flex flex-wrap items-center gap-x-3.5 gap-y-1">
                {selectedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    tabIndex={selectedTags.length > 0 ? 0 : -1}
                    onClick={() => onToggleTag?.(tag)}
                    className="inline-flex items-center gap-1 cursor-pointer hover:opacity-70 transition-opacity"
                  >
                    <span className="underline underline-offset-4 decoration-1">{translateTag(tag)}</span>
                    <span aria-hidden="true" className="text-[0.9em] leading-none">×</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table Header Row */}
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-fm-1">
            <div className={`${listContainerClass} flex justify-between items-baseline ${listColumnsGridClass} text-[1.125rem] md:text-[1rem] text-black pb-1.5`}>
              {renderSortHeader(t('name'), 'name', 'flex-1 min-w-0 md:flex-initial md:col-span-5 xl:col-span-1 xl:flex')}
              {renderSortHeader(t('type'), 'type', 'md:col-span-4 xl:col-span-1', true)}
              {renderSortHeader(t('size'), 'size', 'md:col-span-1 xl:col-span-1', true)}
              {renderSortHeader(t('year'), 'date', 'flex-shrink-0 md:col-span-2 xl:col-span-1 xl:flex')}
              {renderSortHeader(t('status'), 'status', 'hidden xl:flex xl:col-span-1', true)}
            </div>
          </div>
        </div>

        {/* Project Rows */}
        {items.map((item) => {
          const dateStr = formatDateRange(item);
          const isExpandable = isProjectExpandable(item);
          const isExpanded = Boolean(isExpandable && activeId === item._id);
          const canVisitProjectPage = Boolean(item.slug && (item.hasProjectPage ?? item.coverImage));
          const projectHref = item.slug ? localePath(`/work/${item.slug}`) : undefined;
          const projectTags = getProjectTags(item);
          const displayTitle = (locale === 'en' && item.titleEn) ? item.titleEn : item.title;
          const displaySummary = (locale === 'en' && item.summaryEn) ? item.summaryEn : item.summary;
          const displayStatus =
            locale === 'en' && item.statusEn
              ? translateStatus(item.statusEn)
              : translateStatus(item.status);

          return (
            <div
              key={item._id}
              id={`project-${item._id}`}
              className="w-full block text-[1.125rem] md:text-[1rem] text-black scroll-mt-32"
            >
              <div className="grid grid-cols-2 md:grid-cols-12 gap-x-fm-1">
                {/* Continuous Line (Full bredde på iPad, 10 kolonner på mellomstor desktop, 8 kolonner på stor desktop) */}
                <div className={`${listContainerClass} border-t border-black`} />

                {/* Row Container */}
                <div
                  onClick={
                    isExpandable
                      ? (e) => {
                          const target = e.target as HTMLElement;
                          if (!target.closest('button')) {
                            toggleItem(item._id);
                          }
                        }
                      : undefined
                  }
                  className={`${listContainerClass} flex justify-between items-baseline ${listColumnsGridClass} pt-1.5 pb-[calc(0.5*var(--fm))] text-left ${
                    isExpandable ? 'cursor-pointer group' : 'cursor-default'
                  }`}
                >
                  {/* Name */}
                  {isExpandable ? (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleItem(item._id)}
                      className="flex-1 min-w-0 pr-4 md:col-span-5 xl:col-span-1 md:pr-0 font-normal text-left group-hover:opacity-70 transition-opacity bg-transparent border-0 p-0 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-black overflow-hidden"
                    >
                      <OverflowMarquee title={displayTitle}>
                        {renderTypography(displayTitle, locale === 'en' ? 'en-GB' : 'nb')}
                      </OverflowMarquee>
                    </button>
                  ) : (
                    <div className="flex-1 min-w-0 pr-4 md:col-span-5 xl:col-span-1 md:pr-0 font-normal overflow-hidden">
                      <OverflowMarquee title={displayTitle}>
                        {renderTypography(displayTitle, locale === 'en' ? 'en-GB' : 'nb')}
                      </OverflowMarquee>
                    </div>
                  )}

                  {/* Type (hidden on mobile; each tag is individually clickable) */}
                  <div className="hidden md:block md:col-span-4 xl:col-span-1 min-w-0 overflow-hidden">
                    <OverflowMarquee title={projectTags.map((tag) => translateTag(tag)).join(', ')}>
                      {renderTagList(projectTags)}
                    </OverflowMarquee>
                  </div>

                  {/* Size (hidden on mobile) */}
                  <div
                    className={`hidden md:block md:col-span-1 xl:col-span-1 tabular-nums whitespace-nowrap ${
                      isExpandable ? 'group-hover:opacity-70 transition-opacity' : ''
                    }`}
                  >
                    {item.size?.value ? `${item.size.value}\u00A0${(item.size.unit || 'm²').trim()}` : ''}
                  </div>

                  {/* Year */}
                  <div
                    className={`flex-shrink-0 md:col-span-2 xl:col-span-1 tabular-nums whitespace-nowrap text-right xl:text-left ${
                      isExpandable ? 'group-hover:opacity-70 transition-opacity' : ''
                    }`}
                  >
                    {dateStr || ''}
                  </div>

                  {/* Status (hidden on mobile and tablet, shown on xl desktop) */}
                  <div
                    className={`hidden xl:block xl:col-span-1 min-w-0 overflow-hidden ${
                      isExpandable ? 'group-hover:opacity-70 transition-opacity' : ''
                    }`}
                  >
                    <OverflowMarquee title={displayStatus || undefined}>
                      {displayStatus}
                    </OverflowMarquee>
                  </div>
                </div>

                {/* Expanded Content (snappy & instantaneous) */}
                {isExpandable && isExpanded && (
                  <div className={listContainerClass}>
                    <div className={`grid grid-cols-1 ${listColumnsGridClass} pb-8 md:pb-10`}>
                      {/* Left Column: Thumbnail Image if available */}
                      <div className="md:col-span-3 xl:col-span-1 mb-6 md:mb-0 md:pr-4 md:pt-[0.28em]">
                        {item.coverImage ? (
                          item.mobileCoverImage?.url && item.mobileCoverImage.url !== item.coverImage ? (
                            <>
                              <div
                                className="md:hidden relative w-full overflow-hidden bg-transparent"
                                style={{ aspectRatio: item.mobileCoverImage.aspectRatio || 0.75 }}
                              >
                                <SanityImage
                                  src={item.mobileCoverImage.url}
                                  alt={item.mobileCoverImage.alt || item.coverImageAlt || displayTitle}
                                  fill
                                  lqip={item.mobileCoverImage.lqip}
                                  hotspot={item.mobileCoverImage.hotspot}
                                  className="object-cover"
                                  sizes="100vw"
                                />
                              </div>
                              <div
                                className="hidden md:block relative w-full overflow-hidden bg-transparent"
                                style={{ aspectRatio: item.coverImageAspectRatio || 1.33 }}
                              >
                                <SanityImage
                                  src={item.coverImage}
                                  alt={item.coverImageAlt || displayTitle}
                                  fill
                                  lqip={item.coverImageLqip}
                                  hotspot={item.coverImageHotspot}
                                  className="object-cover"
                                  sizes="25vw"
                                />
                              </div>
                            </>
                          ) : (
                            <div
                              className="relative w-full overflow-hidden bg-transparent"
                              style={{ aspectRatio: item.coverImageAspectRatio || 1.33 }}
                            >
                              <SanityImage
                                src={item.coverImage}
                                alt={item.coverImageAlt || displayTitle}
                                fill
                                lqip={item.coverImageLqip}
                                hotspot={item.coverImageHotspot}
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, 25vw"
                              />
                            </div>
                          )
                        ) : null}
                      </div>

                      {/* Right Column: Description & Link */}
                      <div
                        className="md:col-span-9 xl:col-span-4 flex flex-col items-start"
                        style={{ gap: 'var(--fm-half)' }}
                      >
                        {(item.size?.value || displayStatus) && (
                          <div className="md:hidden text-[calc(1rem-1px)] text-black/70 tabular-nums leading-snug">
                            {[
                              item.size?.value
                                ? `${item.size.value}\u00A0${(item.size.unit || 'm²').trim()}`
                                : null,
                              displayStatus || null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}

                        {(displaySummary || item.body) && (
                          displaySummary ? (
                            <ClampedText
                              text={formatTypography(displaySummary)}
                              maxLines={6}
                              className="text-measure-left"
                            />
                          ) : (
                            <div className="text-measure-left line-clamp-6">
                              {item.body}
                            </div>
                          )
                        )}

                        {canVisitProjectPage && projectHref && (
                          <div>
                            <Link
                              href={projectHref}
                              prefetch={true}
                              onClick={() => {
                                try {
                                  window.sessionStorage.setItem(
                                    'st_last_work_project',
                                    item.slug || item._id
                                  );
                                } catch {
                                  // ignorer lagringsfeil
                                }
                              }}
                              className="inline-block border-b border-black hover:opacity-70 transition-opacity"
                            >
                              {t('goToProject')}
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-fm-1 pt-8 text-black/60 text-[1.125rem] md:text-[1rem]">
            <div className={listContainerClass}>
              {t('noProjectsFound')}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
