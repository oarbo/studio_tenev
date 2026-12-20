'use client';

import React, { useCallback, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

interface ProjectMobileColumnsProps {
  col1: React.ReactNode;
  col2: React.ReactNode;
  col3?: React.ReactNode;
  footer: React.ReactNode;
}

/** Oppoverpil som butter mot en horisontal linje (til toppen) */
function ArrowBarUpIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <line x1="3" y1="2.75" x2="13" y2="2.75" />
      <line x1="8" y1="13.5" x2="8" y2="5.5" />
      <polyline points="4.25 9 8 5.25 11.75 9" />
    </svg>
  );
}

/**
 * 2- eller 3-kolonners mobilvisning med horisontal scroll-snap og uavhengig
 * vertikal scrolling i hver kolonne (desktop >= 768px berøres ikke).
 *
 * - Kolonne 1: Hero-bilde, metadata, resten av toppkarusellen
 * - Kolonne 2: All tekst og relaterte nyheter (ingen relaterte prosjekter)
 * - Kolonne 3 (valgfri): Alle øvrige bilder/tegninger fra sidebyggeren
 */
export default function ProjectMobileColumns({
  col1,
  col2,
  col3,
  footer,
}: ProjectMobileColumnsProps) {
  const { locale } = useLanguage();
  const isEn = locale === 'en';
  const scrollerRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeCol, setActiveCol] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  const columns: { key: string; label: string; node: React.ReactNode }[] = [
    {
      key: 'media',
      label: isEn ? 'Images and details' : 'Bilder og metadata',
      node: col1,
    },
    {
      key: 'text',
      label: isEn ? 'Text and news' : 'Tekst og nyheter',
      node: col2,
    },
    ...(col3
      ? [
          {
            key: 'drawings',
            label: isEn ? 'More images and drawings' : 'Flere bilder og tegninger',
            node: col3,
          },
        ]
      : []),
  ];

  const handleHorizontalScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(columns.length - 1, idx));
    setActiveCol((prev) => {
      if (prev === clamped) return prev;
      const activeColEl = colRefs.current[clamped];
      setIsScrolled(Boolean(activeColEl && activeColEl.scrollTop > 40));
      return clamped;
    });
  }, [columns.length]);

  const handleVerticalScroll = useCallback(
    (idx: number) => {
      if (idx !== activeCol) return;
      const colEl = colRefs.current[idx];
      setIsScrolled(Boolean(colEl && colEl.scrollTop > 40));
    },
    [activeCol]
  );

  const scrollToColumn = useCallback((idx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: 'smooth',
    });
  }, []);

  const scrollActiveToTop = useCallback(() => {
    const colEl = colRefs.current[activeCol];
    if (!colEl) return;
    colEl.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeCol]);

  return (
    <div className="md:hidden relative w-full h-[100dvh] bg-white">
      <div
        ref={scrollerRef}
        onScroll={handleHorizontalScroll}
        className="w-full h-[100dvh] flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {columns.map((col, idx) => (
          <div
            key={col.key}
            ref={(el) => {
              colRefs.current[idx] = el;
            }}
            onScroll={() => handleVerticalScroll(idx)}
            className="w-screen min-w-full shrink-0 h-[100dvh] overflow-y-auto overflow-x-hidden snap-start snap-always overscroll-y-contain flex flex-col justify-between bg-white"
          >
            <div className="w-full flex flex-col pt-[4.25rem]">
              {col.node}
            </div>
            <div className="w-full shrink-0 pt-14 pb-20">
              {footer}
            </div>
          </div>
        ))}
      </div>

      {/* Liquid-glass pillenavigasjon med kolonne-indikator og til-toppen-pil */}
      <nav
        aria-label={isEn ? 'Project navigation' : 'Prosjektnavigasjon'}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3.5 h-10 rounded-full text-black"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.52) 100%)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.72)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 -1px 0 rgba(0, 0, 0, 0.04), 0 8px 28px rgba(0, 0, 0, 0.12), 0 1px 3px rgba(0, 0, 0, 0.08)',
        }}
      >
        {columns.length > 1 && (
          <div className="flex items-center">
            {columns.map((col, idx) => {
              const isActive = activeCol === idx;
              return (
                <button
                  key={col.key}
                  type="button"
                  aria-label={col.label}
                  aria-current={isActive ? 'true' : undefined}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => scrollToColumn(idx)}
                  className="project-hero-tick-btn"
                >
                  <span aria-hidden="true" className="project-hero-tick" />
                </button>
              );
            })}
          </div>
        )}

        {columns.length > 1 && (
          <span aria-hidden="true" className="w-px h-3.5 bg-black/15 shrink-0" />
        )}

        <button
          type="button"
          aria-label={isEn ? 'Back to top' : 'Til toppen'}
          onClick={scrollActiveToTop}
          className={`flex items-center justify-center w-6 h-6 p-0 m-0 bg-transparent border-0 text-black cursor-pointer transition-opacity duration-200 ${
            isScrolled ? 'opacity-100' : 'opacity-45'
          }`}
        >
          <ArrowBarUpIcon />
        </button>
      </nav>
    </div>
  );
}
