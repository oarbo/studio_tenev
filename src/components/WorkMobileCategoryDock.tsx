'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useWorkCategory, WorkCategory } from '@/context/WorkCategoryContext';

/**
 * Sticky hovedkategorivelger nederst på mobil (< 768px) for /work.
 * Ren tekst uten boks: viser aktiv kategori («Alle» / «All» som standard).
 * Ved trykk fader alle valgene inn på samme linje og posisjon (aktiv har underlinje).
 * Påvirker aldri tablet eller desktop.
 */
export default function WorkMobileCategoryDock() {
  const { locale, t } = useLanguage();
  const { activeCategory, setCategory } = useWorkCategory();
  const [isOpen, setIsOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  const categories: { key: WorkCategory; label: string }[] = [
    { key: 'all', label: t('categoryAllMobile') },
    { key: 'bolig', label: t('categoryResidential') },
    { key: 'naering', label: t('categoryCommercial') },
    {
      key: 'destinasjonsutvikling',
      label: locale === 'en' ? 'Destination' : t('categoryDestinationMobile'),
    },
  ];

  const activeLabel =
    categories.find((c) => c.key === activeCategory)?.label || t('categoryAllMobile');

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Lukk automatisk ved scroll på 100px opp eller ned
  useEffect(() => {
    if (!isOpen) return;
    const startY = window.scrollY;

    const handleScroll = () => {
      if (Math.abs(window.scrollY - startY) >= 100) {
        setIsOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isOpen]);

  const handleSelect = (key: WorkCategory) => {
    const changed = key !== activeCategory;
    setCategory(key);
    setIsOpen(false);
    if (changed && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="md:landscape:hidden xl:hidden sticky bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))] z-30 w-full h-12 flex justify-center items-center pointer-events-none px-side-padding mt-4">
      {/* Ren hvit bunnstripe som fader synkront med kategorimenyen */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 right-0 -z-10 pointer-events-none bg-white"
        style={{
          height: 'calc(4.25rem + env(safe-area-inset-bottom))',
          opacity: isOpen ? 1 : 0,
          transitionProperty: 'opacity',
          transitionDuration: '150ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <div
        ref={dockRef}
        className="relative grid place-items-center pointer-events-none"
      >
        {/* Lukket tilstand: kun aktiv kategori i ren tekst */}
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="mobile-work-category-menu"
          aria-label={
            locale === 'en'
              ? 'Filter projects by category'
              : 'Filtrer prosjekter etter kategori'
          }
          tabIndex={isOpen ? -1 : 0}
          onClick={() => setIsOpen(true)}
          className={`col-start-1 row-start-1 cursor-pointer bg-transparent border-0 px-2 py-1 text-[1rem] md:text-[1.2rem] leading-tight font-normal text-black whitespace-nowrap transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isOpen
              ? 'opacity-0 pointer-events-none'
              : 'opacity-100 pointer-events-auto'
          }`}
        >
          {activeLabel}
        </button>

        {/* Åpen tilstand: alle valg på samme sted, aktiv med underlinje */}
        <nav
          id="mobile-work-category-menu"
          aria-label={locale === 'en' ? 'Categories' : 'Kategorier'}
          aria-hidden={!isOpen}
          className={`col-start-1 row-start-1 flex flex-wrap justify-center items-center gap-x-3.5 gap-y-1.5 transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                tabIndex={isOpen ? 0 : -1}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => handleSelect(cat.key)}
                className={`cursor-pointer bg-transparent border-0 p-0 text-[1rem] md:text-[1.2rem] leading-tight font-normal text-black whitespace-nowrap ${
                  isActive ? 'underline underline-offset-4 decoration-1' : ''
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
