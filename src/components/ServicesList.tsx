'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';
import { SERVICE_PHASES, type ServicePhase } from '@/data/servicePhases';

export type { ServicePhase } from '@/data/servicePhases';

interface ServicesListProps {
  phases?: ServicePhase[];
  ctaLabel?: string;
}

export default function ServicesList({ phases, ctaLabel }: ServicesListProps = {}) {
  const { locale, localePath, t } = useLanguage();
  const [activeId, setActiveId] = useState<string | null>(null);
  const lang = locale === 'en' ? 'en-GB' : 'nb';
  const activePhases = phases && phases.length > 0 ? phases : SERVICE_PHASES;

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash) {
        const found = activePhases.find((p) => p.id === hash || `fase-${p.number}` === hash);
        if (found) {
          setActiveId(found.id);
          setTimeout(() => {
            const el = document.getElementById(found.id);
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
  }, [activePhases]);

  const toggleItem = (id: string) => {
    setActiveId(activeId === id ? null : id);
  };

  return (
    <div className="w-full flex flex-col">
      {activePhases.map((phase, index) => {
        const isActive = activeId === phase.id;
        const title = locale === 'en' ? (phase.titleEn || phase.title) : phase.title;
        const description = locale === 'en' ? (phase.descriptionEn || phase.description) : phase.description;

        return (
          <div key={phase.id} id={phase.id} className="w-full scroll-mt-32">
            <div
              className={`border-black ${index === 0 ? 'border-t' : ''} ${
                index === activePhases.length - 1 ? '' : 'border-b'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItem(phase.id)}
                aria-expanded={isActive}
                className="w-full text-left pt-1.5 pb-[calc(1*var(--fm))] md:pb-[calc(0.5*var(--fm))] cursor-pointer focus:outline-none group"
              >
                <div className="flex items-baseline gap-[0.85em] text-black text-[1.125rem] md:text-[1.2rem] leading-(--line-height) group-hover:opacity-70 transition-opacity">
                  <span className="tabular-nums shrink-0 text-black">{phase.number}</span>
                  <span>{renderTypography(title, lang)}</span>
                </div>
              </button>

              <div
                className={`w-full grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden min-h-0">
                  <div className="w-full pb-6 md:pb-8 pt-1 flex flex-col text-black text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                    {description.split('\n\n').map((para, i) => (
                      <p key={i} className="leading-(--line-height)">
                        {renderTypography(para, lang)}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Avsluttende CTA */}
      <div className="mt-[calc(2*var(--fm))] text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
        <Link
          href={localePath('/kontakt')}
          className="underline underline-offset-4 decoration-1 cursor-pointer inline-block"
        >
          {ctaLabel || t('bookConsultation')}
        </Link>
      </div>
    </div>
  );
}
