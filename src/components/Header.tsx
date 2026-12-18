'use client';

import React, { ReactNode, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/i18n/LanguageContext';
import { useWorkCategory, WorkCategory } from '@/context/WorkCategoryContext';

interface HeaderProps {
  projectTitle?: ReactNode | string;
  projectTitleEn?: string;
}

function getRootFontSize(): number {
  if (typeof window === 'undefined') return 16;
  return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

export default function Header({ projectTitle, projectTitleEn }: HeaderProps) {
  const { locale, localePath, t } = useLanguage();
  const { activeCategory, setCategory } = useWorkCategory();
  const displayProjectTitle = locale === 'en' && projectTitleEn ? projectTitleEn : projectTitle;
  const pathname = usePathname() || '/';
  const titleRef = useRef<HTMLDivElement>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Justerer midtstilt kategori/prosjekt-tittel ved scroll på prosjektsider (rAF-throttlet)
  useEffect(() => {
    if (!projectTitle) return;

    let rafId: number | null = null;

    const updateHeaderState = () => {
      rafId = null;
      const el = titleRef.current;
      if (!el) return;

      const rootPx = getRootFontSize();
      const first =
        document.querySelector('#project-details > div > *') ||
        document.querySelector('#project-details');
      if (!first) {
        el.style.transform = '';
        el.style.opacity = '';
        return;
      }

      const gap = 1.33 * rootPx;
      const restBottom = el.offsetTop + el.offsetHeight;
      const textTop = first.getBoundingClientRect().top;
      const dy = Math.min(0, textTop - gap - restBottom);
      el.style.transform = dy === 0 ? '' : `translateY(${dy}px)`;
      if (dy < 0) {
        const fadeDist = window.innerWidth < 768 ? 35 : 50;
        const op = Math.max(0, 1 + dy / fadeDist);
        el.style.opacity = op.toFixed(2);
        el.style.pointerEvents = op <= 0.05 ? 'none' : 'auto';
      } else {
        el.style.opacity = '';
        el.style.pointerEvents = 'auto';
      }
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateHeaderState);
      }
    };

    updateHeaderState();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [projectTitle, pathname]);

  // Escape-tast for å lukke mobilmenyen
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const navLinks = [
    { name: t('work'), href: localePath('/work'), key: 'work' },
    { name: t('studio'), href: localePath('/studio'), key: 'studio' },
    { name: t('news'), href: localePath('/news'), key: 'news' },
  ];

  const isWorkIndexPage = pathname === '/work' || pathname === '/en/work';

  return (
    <>
      <header
        className="fixed top-0 left-0 w-full z-[9999] bg-transparent pointer-events-none flex justify-center"
        style={{ paddingTop: '1.3em' }}
      >
        {/* TOP RIGHT: Desktop Navigation & Mobile Menu Button */}
        <div className="absolute right-0 px-side-padding pointer-events-auto">
          {/* Desktop Nav */}
          <nav
            aria-label={locale === 'en' ? 'Primary navigation' : 'Hovednavigasjon'}
            className="hidden md:flex justify-end text-[1.33rem] font-normal text-black"
          >
            <ul className="flex gap-[1em] leading-tight whitespace-nowrap">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  pathname.startsWith(`${link.href}/`) ||
                  (link.key === 'work' &&
                    (pathname.startsWith('/projects/') || pathname.startsWith('/en/projects/')));

                return (
                  <li key={link.key}>
                    <Link
                      href={link.href}
                      prefetch={true}
                      className={`hover:underline hover:underline-offset-4 hover:decoration-1 ${
                        isActive ? 'underline underline-offset-4 decoration-1' : ''
                      }`}
                    >
                      {link.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={
              isMobileMenuOpen
                ? locale === 'en'
                  ? 'Close menu'
                  : 'Lukk meny'
                : locale === 'en'
                ? 'Open menu'
                : 'Åpne meny'
            }
            className="flex md:hidden items-center justify-end text-[1.33rem] font-normal leading-tight cursor-pointer hover:underline underline-offset-4 decoration-1 bg-transparent border-0 p-0 text-black"
          >
            {isMobileMenuOpen
              ? locale === 'en'
                ? 'Close'
                : 'Lukk'
              : locale === 'en'
              ? 'Menu'
              : 'Meny'}
          </button>
        </div>

        {/* TOP LEFT: Site Title (Logo) + Mobilmeny */}
        <div className="absolute left-0 px-side-padding pointer-events-auto flex items-center">
          <div className="relative flex items-center">
            <Link
              href={localePath('/')}
              prefetch={true}
              onClick={() => setIsMobileMenuOpen(false)}
              style={{
                transitionProperty: 'opacity',
                transitionDuration: '150ms',
                transitionTimingFunction: 'ease-out',
              }}
              className={`whitespace-nowrap leading-tight text-[1.33rem] font-normal uppercase tracking-[0.25em] text-black ${
                isMobileMenuOpen
                  ? 'opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto'
                  : 'opacity-100'
              }`}
            >
              Studio Tenev
            </Link>

            <nav
              aria-label={locale === 'en' ? 'Mobile navigation' : 'Mobilnavigasjon'}
              className={`absolute left-0 top-0 flex md:hidden text-[1.33rem] font-normal leading-tight text-black ${
                isMobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <ul className="flex gap-[1em] leading-tight whitespace-nowrap">
                {navLinks.map((link, idx) => {
                  const isActive =
                    pathname === link.href ||
                    pathname.startsWith(`${link.href}/`) ||
                    (link.key === 'work' &&
                      (pathname.startsWith('/projects/') || pathname.startsWith('/en/projects/')));

                  const delayMs = isMobileMenuOpen ? 25 + idx * 25 : 0;

                  return (
                    <li
                      key={link.key}
                      style={{
                        transitionProperty: 'opacity',
                        transitionDuration: isMobileMenuOpen ? '120ms' : '80ms',
                        transitionTimingFunction: 'ease-out',
                        transitionDelay: `${delayMs}ms`,
                      }}
                      className={isMobileMenuOpen ? 'opacity-100' : 'opacity-0'}
                    >
                      <Link
                        href={link.href}
                        prefetch={true}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`hover:underline hover:underline-offset-4 hover:decoration-1 ${
                          isActive ? 'underline underline-offset-4 decoration-1' : ''
                        }`}
                      >
                        {link.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>

        {/* TOP CENTER: Categories on /work and /en/work (Desktop only) */}
        {isWorkIndexPage && !displayProjectTitle ? (
          <div
            ref={titleRef}
            className="absolute left-1/2 -translate-x-1/2 pointer-events-auto hidden xl:block pt-[0.29rem]"
          >
            <nav
              aria-label={locale === 'en' ? 'Project categories' : 'Prosjektkategorier'}
              className="text-[1rem] font-normal text-black"
            >
              <ul className="flex gap-[1em] leading-tight whitespace-nowrap">
                {[
                  { key: 'all' as WorkCategory, label: t('viewAll') },
                  { key: 'bolig' as WorkCategory, label: t('categoryResidential') },
                  { key: 'naering' as WorkCategory, label: t('categoryCommercial') },
                  { key: 'destinasjonsutvikling' as WorkCategory, label: t('categoryDestination') },
                ].map((cat) => {
                  const isActive = activeCategory === cat.key;
                  return (
                    <li key={cat.key}>
                      <button
                        type="button"
                        onClick={() => setCategory(cat.key)}
                        className={`cursor-pointer p-0 m-0 leading-tight bg-transparent border-0 font-normal hover:underline hover:underline-offset-4 hover:decoration-1 ${
                          isActive ? 'underline underline-offset-4 decoration-1 font-normal' : ''
                        }`}
                      >
                        {cat.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        ) : null}
      </header>

      {/* Gjennomsiktig klikkområde som lukker mobilmenyen */}
      {isMobileMenuOpen && (
        <div
          id="mobile-menu"
          aria-hidden="true"
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-[9998] bg-transparent md:hidden"
        />
      )}
    </>
  );
}
