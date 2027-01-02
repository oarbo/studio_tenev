'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import SanityImage, { SanityHotspot } from './SanityImage';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';
import { sanitizeHref } from '@/utils/format';

export interface ExpandingListItem {
  _id: string;
  tag?: string;
  date: string | number;
  title: string;
  titleEn?: string;
  image?: string;
  imageAlt?: string;
  imageLqip?: string;
  imageAspectRatio?: number;
  imageHotspot?: SanityHotspot;
  content: React.ReactNode;
  contentEn?: React.ReactNode;
  link?: string;
}

interface NewsListProps {
  items: ExpandingListItem[];
  initialActiveId?: string | null;
  variant?: 'default' | 'project';
}

const MARQUEE_BASE_SPEED_PX_PER_SEC = 48;
const MARQUEE_MAX_SPEED_PX_PER_SEC = 85;
const MARQUEE_HOVER_DELAY_MS = 180;
const MARQUEE_RETURN_MS = 420;
const LONG_PRESS_DELAY_MS = 220;

function MarqueeTitle({
  children,
  textKey,
  isHovered,
}: {
  children: React.ReactNode;
  textKey: string;
  isHovered: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [overflowPx, setOverflowPx] = useState(0);
  const [isReturning, setIsReturning] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const prevHoveredRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;
    const rawOverflow = text.scrollWidth - container.clientWidth;
    setOverflowPx(rawOverflow > 2 ? Math.ceil(rawOverflow) + 12 : 0);
  }, []);

  useLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => measure());
    ro.observe(container);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [measure, textKey]);

  useEffect(() => {
    const wasHovered = prevHoveredRef.current;
    prevHoveredRef.current = isHovered;

    if (returnTimerRef.current) {
      clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }

    if (isHovered) {
      Promise.resolve().then(() => setIsReturning(false));
      return;
    }

    if (wasHovered && overflowPx > 0 && !prefersReducedMotion) {
      Promise.resolve().then(() => setIsReturning(true));
      returnTimerRef.current = setTimeout(() => {
        setIsReturning(false);
        returnTimerRef.current = null;
      }, MARQUEE_RETURN_MS + 80);
    }

    return () => {
      if (returnTimerRef.current) {
        clearTimeout(returnTimerRef.current);
        returnTimerRef.current = null;
      }
    };
  }, [isHovered, overflowPx, prefersReducedMotion]);

  const canAnimate = overflowPx > 0 && !prefersReducedMotion;
  const isActiveMarquee = canAnimate && isHovered;
  const isAnimatingOrReturning = canAnimate && (isHovered || isReturning);
  const dynamicSpeed = Math.min(
    MARQUEE_MAX_SPEED_PX_PER_SEC,
    MARQUEE_BASE_SPEED_PX_PER_SEC + overflowPx * 0.12
  );
  const scrollDurationSec = Math.max(1.8, overflowPx / dynamicSpeed);

  return (
    <div ref={containerRef} className="w-full min-w-0 overflow-hidden">
      <span
        ref={textRef}
        onTransitionEnd={(e) => {
          if (e.propertyName === 'transform' && !isHovered) {
            if (returnTimerRef.current) {
              clearTimeout(returnTimerRef.current);
              returnTimerRef.current = null;
            }
            setIsReturning(false);
          }
        }}
        className={
          isAnimatingOrReturning
            ? 'inline-block whitespace-nowrap will-change-transform'
            : 'block whitespace-nowrap overflow-hidden text-ellipsis'
        }
        style={
          isAnimatingOrReturning
            ? {
                transform: isActiveMarquee
                  ? `translate3d(-${overflowPx}px, 0, 0)`
                  : 'translate3d(0, 0, 0)',
                transitionProperty: 'transform',
                transitionDuration: isActiveMarquee
                  ? `${scrollDurationSec.toFixed(2)}s`
                  : `${MARQUEE_RETURN_MS}ms`,
                transitionDelay: isActiveMarquee ? `${MARQUEE_HOVER_DELAY_MS}ms` : '0ms',
                transitionTimingFunction: isActiveMarquee
                  ? 'linear'
                  : 'cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
      >
        {children}
      </span>
    </div>
  );
}

function formatDotDate(value: string | number): string {
  const str = String(value ?? '').trim();
  // Konverter 01/05/2026 -> 01.05.2026
  const slashMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (slashMatch) {
    return `${slashMatch[1]}.${slashMatch[2]}.${slashMatch[3]}`;
  }
  return str;
}

export default function NewsList({
  items,
  initialActiveId,
  variant = 'default',
}: NewsListProps) {
  const { locale, localePath, t, translateTag } = useLanguage();
  const [activeId, setActiveId] = useState<string | null>(() => {
    return initialActiveId !== undefined ? initialActiveId : (items[0]?._id ?? null);
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressActiveRef = useRef(false);
  const pressStartRef = useRef<{ x: number; y: number } | null>(null);

  const isProjectVariant = variant === 'project';

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearLongPressTimer();
    };
  }, [clearLongPressTimer]);

  const handleTouchPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
      if (e.pointerType !== 'touch') return;
      clearLongPressTimer();
      longPressActiveRef.current = false;
      pressStartRef.current = { x: e.clientX, y: e.clientY };

      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        longPressActiveRef.current = true;
        setHoveredId(id);
      }, LONG_PRESS_DELAY_MS);
    },
    [clearLongPressTimer]
  );

  const handleTouchPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
      if (e.pointerType !== 'touch' || !pressStartRef.current) return;
      const dx = Math.abs(e.clientX - pressStartRef.current.x);
      const dy = Math.abs(e.clientY - pressStartRef.current.y);
      if (dx > 10 || dy > 10) {
        clearLongPressTimer();
        if (longPressActiveRef.current) {
          longPressActiveRef.current = false;
          setHoveredId((prev) => (prev === id ? null : prev));
        }
      }
    },
    [clearLongPressTimer]
  );

  const handleTouchPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
      if (e.pointerType !== 'touch') return;
      clearLongPressTimer();
      pressStartRef.current = null;
      if (longPressActiveRef.current) {
        setHoveredId((prev) => (prev === id ? null : prev));
      }
    },
    [clearLongPressTimer]
  );

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#news-')) {
        const targetId = hash.replace('#news-', '');
        setActiveId(targetId);
        setTimeout(() => {
          const el = document.getElementById(`news-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 150);
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const toggleItem = (id: string) => {
    setActiveId((prev) => {
      const nextId = prev === id ? null : id;
      if (nextId && typeof window !== 'undefined' && window.innerWidth < 768) {
        setTimeout(() => {
          const el = document.getElementById(`news-${id}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 120);
      }
      return nextId;
    });
  };

  const handleButtonClick = (id: string) => {
    if (longPressActiveRef.current) {
      longPressActiveRef.current = false;
      return;
    }
    toggleItem(id);
  };

  if (isProjectVariant) {
    return (
      <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-x-fm-1">
        <div className="col-span-1 md:col-span-12 xl:col-start-3 xl:col-span-8">
          <div className="text-measure flex flex-col">
            <h2 className="text-[1.125rem] md:text-[1rem] font-normal leading-tight text-black mb-[0.65rem]">
              {t('relatedNews')}
            </h2>
            {items.map((item, index) => {
              const isActive = activeId === item._id;
              const isRowHovered = hoveredId === item._id;
              const rawTitle = locale === 'en' && item.titleEn ? item.titleEn : item.title;
              const titleLang = locale === 'en' ? 'en-GB' : 'nb';

              return (
                <div
                  key={item._id}
                  id={`news-${item._id}`}
                  className={`w-full border-black scroll-mt-32 ${index === 0 ? 'border-t' : ''} ${
                    index === items.length - 1 ? '' : 'border-b'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleButtonClick(item._id)}
                    onPointerDown={(e) => handleTouchPointerDown(e, item._id)}
                    onPointerMove={(e) => handleTouchPointerMove(e, item._id)}
                    onPointerUp={(e) => handleTouchPointerEnd(e, item._id)}
                    onPointerCancel={(e) => handleTouchPointerEnd(e, item._id)}
                    onContextMenu={(e) => {
                      if (longPressActiveRef.current) e.preventDefault();
                    }}
                    onMouseEnter={() => setHoveredId(item._id)}
                    onMouseLeave={() =>
                      setHoveredId((prev) => (prev === item._id ? null : prev))
                    }
                    onFocus={() => setHoveredId(item._id)}
                    onBlur={() =>
                      setHoveredId((prev) => (prev === item._id ? null : prev))
                    }
                    aria-expanded={isActive}
                    className="w-full grid grid-cols-[minmax(6.2rem,32%)_minmax(0,1fr)] md:grid-cols-4 gap-x-4 md:gap-x-fm-1 text-left items-start md:items-baseline pt-2 pb-[calc(1*var(--fm))] md:pt-1.5 md:pb-[calc(0.5*var(--fm))] cursor-pointer select-none md:select-auto focus:outline-none focus-visible:ring-1 focus-visible:ring-black"
                  >
                    <div className="news-date-col flex items-baseline md:col-span-1 min-w-0 text-black text-[1.125rem] md:text-[1rem] leading-(--line-height)">
                      <span className="tabular-nums shrink-0 whitespace-nowrap">
                        {formatDotDate(item.date)}
                      </span>
                      {item.tag && (
                        <span className="news-desktop-tag hidden xl:inline-block ml-[2em] text-[calc(1rem-3px)] whitespace-nowrap">
                          {translateTag(item.tag)}
                        </span>
                      )}
                    </div>

                    <div className="md:col-span-3 min-w-0 text-black text-[1.125rem] md:text-[1rem] leading-(--line-height)">
                      <span className="xl:hidden">
                        {renderTypography(rawTitle, titleLang)}
                      </span>
                      <span className="hidden xl:block">
                        <MarqueeTitle textKey={`${item._id}-${rawTitle}`} isHovered={isRowHovered}>
                          {renderTypography(rawTitle, titleLang)}
                        </MarqueeTitle>
                      </span>
                    </div>
                  </button>

                  <div
                    className={`w-full grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive && Boolean(item.image || item.content || item.link)
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden min-h-0">
                      <div className="w-full grid grid-cols-1 md:grid-cols-4 gap-x-fm-1 pb-8 md:pb-10">
                        {item.image && (
                          <>
                            <div className="md:hidden w-full mb-6">
                              <div
                                className="relative w-full"
                                style={{ aspectRatio: item.imageAspectRatio || 1 }}
                              >
                                <SanityImage
                                  src={item.image}
                                  alt={item.imageAlt || item.title}
                                  fill
                                  lqip={item.imageLqip}
                                  hotspot={item.imageHotspot}
                                  className="object-contain object-left"
                                  sizes="100vw"
                                />
                              </div>
                            </div>
                            <div className="hidden md:block md:col-span-1 relative pr-2 md:pt-[0.28em]">
                              <div
                                className="relative w-full"
                                style={{ aspectRatio: item.imageAspectRatio || 1 }}
                              >
                                <SanityImage
                                  src={item.image}
                                  alt={item.imageAlt || item.title}
                                  fill
                                  lqip={item.imageLqip}
                                  hotspot={item.imageHotspot}
                                  className="object-contain object-top"
                                  sizes="20vw"
                                />
                              </div>
                            </div>
                          </>
                        )}

                        <div
                          className={`${
                            item.image ? 'md:col-span-3' : 'md:col-start-2 md:col-span-3'
                          } text-black text-[1.125rem] md:text-[1rem] flex flex-col items-start`}
                          style={{ gap: 'var(--fm-half)' }}
                        >
                          <div className="w-full">
                            {locale === 'en' && item.contentEn ? item.contentEn : item.content}
                          </div>

                          {item.link && sanitizeHref(item.link) && (
                            <div>
                              <Link
                                href={
                                  item.link.startsWith('http')
                                    ? sanitizeHref(item.link)!
                                    : localePath(sanitizeHref(item.link)!)
                                }
                                className="inline-block border-b border-black hover:opacity-70 transition-opacity"
                                target={item.link.startsWith('http') ? '_blank' : undefined}
                                rel={
                                  item.link.startsWith('http') ? 'noopener noreferrer' : undefined
                                }
                              >
                                {t('readMore')}
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      {items.map((item, index) => {
        const isActive = activeId === item._id;
        const isRowHovered = hoveredId === item._id;
        const rawTitle = locale === 'en' && item.titleEn ? item.titleEn : item.title;
        const titleLang = locale === 'en' ? 'en-GB' : 'nb';

        return (
          <div
            key={item._id}
            id={`news-${item._id}`}
            className="w-full grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 group scroll-mt-32"
          >
            {/* Inner Container: List Item (Full bredde på iPad, kolonne 3-10 på stor desktop) */}
            <div
              className={`col-span-1 md:col-span-12 xl:col-start-3 xl:col-span-8 border-black ${
                index === 0 ? 'border-t' : ''
              } ${index === items.length - 1 ? '' : 'border-b'}`}
            >
              {/* Header / Closed State */}
              <button
                type="button"
                onClick={() => toggleItem(item._id)}
                onMouseEnter={() => setHoveredId(item._id)}
                onMouseLeave={() =>
                  setHoveredId((prev) => (prev === item._id ? null : prev))
                }
                onFocus={() => setHoveredId(item._id)}
                onBlur={() =>
                  setHoveredId((prev) => (prev === item._id ? null : prev))
                }
                aria-expanded={isActive}
                className="w-full grid grid-cols-[minmax(6.2rem,32%)_minmax(0,1fr)] md:grid-cols-12 xl:grid-cols-8 gap-x-4 md:gap-x-fm-1 text-left items-start pt-2 pb-[calc(1*var(--fm))] md:pt-1.5 md:pb-[calc(0.5*var(--fm))] cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-black group"
              >
                {/* Date + Tag: Uten tag på mobil/iPad (< xl), med tag på desktop (>= xl) */}
                <div className="news-date-col flex items-baseline md:col-span-3 xl:col-span-2 min-w-0 text-black text-[1.125rem] md:text-[1rem] leading-(--line-height) group-hover:opacity-70 transition-opacity">
                  <span className="tabular-nums shrink-0 whitespace-nowrap">
                    {formatDotDate(item.date)}
                  </span>
                  {item.tag && (
                    <span className="news-desktop-tag hidden xl:inline-block ml-[2em] text-[calc(1rem-3px)] whitespace-nowrap">
                      {translateTag(item.tag)}
                    </span>
                  )}
                </div>

                {/* Title: Flerlinjes på mobil/iPad (< xl), én linje med truncate + marquee på desktop (>= xl) */}
                <div className="md:col-span-9 xl:col-span-6 min-w-0 text-black text-[1.125rem] md:text-[1rem] leading-(--line-height) group-hover:opacity-70 transition-opacity">
                  <span className="xl:hidden">
                    {renderTypography(rawTitle, titleLang)}
                  </span>
                  <span className="hidden xl:block">
                    <MarqueeTitle textKey={`${item._id}-${rawTitle}`} isHovered={isRowHovered}>
                      {renderTypography(rawTitle, titleLang)}
                    </MarqueeTitle>
                  </span>
                </div>
              </button>

              {/* Expanded Content with smooth CSS Grid slide animation */}
              <div
                className={`w-full grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive && Boolean(item.image || item.content || item.link)
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden min-h-0">
                  <div className="w-full grid grid-cols-1 md:grid-cols-12 xl:grid-cols-8 gap-x-fm-1 pb-8 md:pb-10">
                    {/* Mobile Image */}
                    <div className="md:hidden w-full mb-6">
                      {item.image && (
                        <div
                          className="relative w-full"
                          style={{ aspectRatio: item.imageAspectRatio || 1 }}
                        >
                          <SanityImage
                            src={item.image}
                            alt={item.imageAlt || item.title}
                            fill
                            lqip={item.imageLqip}
                            hotspot={item.imageHotspot}
                            className="object-contain object-left"
                            sizes="100vw"
                          />
                        </div>
                      )}
                    </div>

                    {/* Desktop Image */}
                    <div className="hidden md:block md:col-span-3 xl:col-span-2 relative pr-4 md:pt-[0.28em]">
                      {item.image && (
                        <div
                          className="relative w-full"
                          style={{ aspectRatio: item.imageAspectRatio || 1 }}
                        >
                          <SanityImage
                            src={item.image}
                            alt={item.imageAlt || item.title}
                            fill
                            lqip={item.imageLqip}
                            hotspot={item.imageHotspot}
                            className="object-contain object-top"
                            sizes="25vw"
                          />
                        </div>
                      )}
                    </div>

                    {/* Text Content */}
                    <div
                      className="md:col-span-9 xl:col-span-6 text-black text-[1.125rem] md:text-[1rem] flex flex-col items-start"
                      style={{ gap: 'var(--fm-half)' }}
                    >
                      <div className="text-measure-left">
                        {locale === 'en' && item.contentEn ? item.contentEn : item.content}
                      </div>

                      {item.link && sanitizeHref(item.link) && (
                        <div>
                          <Link
                            href={
                              item.link.startsWith('http')
                                ? sanitizeHref(item.link)!
                                : localePath(sanitizeHref(item.link)!)
                            }
                            className="inline-block border-b border-black hover:opacity-70 transition-opacity"
                            target={item.link.startsWith('http') ? '_blank' : undefined}
                            rel={item.link.startsWith('http') ? 'noopener noreferrer' : undefined}
                          >
                            {t('readMore')}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
