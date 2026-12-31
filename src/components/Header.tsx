'use client';

import React, { ReactNode, useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/i18n/LanguageContext';
import { useWorkCategory, WorkCategory } from '@/context/WorkCategoryContext';
import { renderTypography } from '@/utils/typography';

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
  const headerRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const projectTitleOuterRef = useRef<HTMLDivElement>(null);
  const projectTitleInnerRef = useRef<HTMLDivElement>(null);
  const categoryListRef = useRef<HTMLUListElement>(null);
  const categoryBtnRefs = useRef<Map<WorkCategory, HTMLButtonElement>>(new Map());
  const categoryCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [categoryMenuOpenPath, setCategoryMenuOpenPath] = useState<string | null>(null);

  const isCategoryMenuOpen = categoryMenuOpenPath === pathname;

  const openCategoryMenu = useCallback(() => {
    if (categoryCloseTimerRef.current) {
      clearTimeout(categoryCloseTimerRef.current);
      categoryCloseTimerRef.current = null;
    }
    setCategoryMenuOpenPath(pathname);
  }, [pathname]);

  const scheduleCloseCategoryMenu = useCallback(() => {
    if (categoryCloseTimerRef.current) {
      clearTimeout(categoryCloseTimerRef.current);
    }
    categoryCloseTimerRef.current = setTimeout(() => {
      setCategoryMenuOpenPath(null);
      categoryCloseTimerRef.current = null;
    }, 110);
  }, []);

  const closeCategoryMenuImmediately = useCallback(() => {
    if (categoryCloseTimerRef.current) {
      clearTimeout(categoryCloseTimerRef.current);
      categoryCloseTimerRef.current = null;
    }
    setCategoryMenuOpenPath(null);
  }, []);

  useEffect(() => {
    return () => {
      if (categoryCloseTimerRef.current) {
        clearTimeout(categoryCloseTimerRef.current);
      }
    };
  }, []);

  // Lukk mobilmenyen automatisk når brukeren scroller et lite stykke nedover
  // (capture: true fanger også scrolling inne i prosjektsidens mobilkolonner)
  useEffect(() => {
    if (!isMobileMenuOpen || typeof window === 'undefined') return;

    const startPositions = new Map<EventTarget, number>();
    const COLLAPSE_THRESHOLD_PX = 100;

    const getScrollTop = (target: EventTarget | null): number => {
      if (!target || target === document || target === window) {
        return window.scrollY;
      }
      if (target instanceof HTMLElement) {
        return target.scrollTop;
      }
      return 0;
    };

    const handleScroll = (e: Event) => {
      const target = e.target || window;
      const currentTop = getScrollTop(target);
      if (!startPositions.has(target)) {
        startPositions.set(target, currentTop);
        return;
      }
      const startTop = startPositions.get(target)!;
      if (Math.abs(currentTop - startTop) > COLLAPSE_THRESHOLD_PX) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, [isMobileMenuOpen]);

  // Justerer midtstilt prosjekttittel mykt bort ved scroll ned i metadata/tekst (rAF-throttlet)
  useEffect(() => {
    if (!displayProjectTitle) return;

    let rafId: number | null = null;

    const updateHeaderState = () => {
      rafId = null;
      const outerEl = projectTitleOuterRef.current;
      const innerEl = projectTitleInnerRef.current;
      if (!outerEl || !innerEl) return;

      const rootPx = getRootFontSize();
      const first =
        document.querySelector('#project-metadata dl') ||
        document.querySelector('#project-metadata table') ||
        document.querySelector('#project-metadata > div') ||
        document.querySelector('#project-details > div > *') ||
        document.querySelector('#project-details');
      if (!first) {
        innerEl.style.transform = '';
        innerEl.style.opacity = '';
        return;
      }

      const restBottom = outerEl.getBoundingClientRect().bottom;
      const textTop = first.getBoundingClientRect().top;
      // Prosjekttittelen skal være 100 % borte allerede før metadata-listen lander ved Pil ned (6rem),
      // slik at den aldri blir stående igjen som grå spøkelsestekst.
      const fadeEnd = restBottom + 3.5 * rootPx;
      const fadeStart = fadeEnd + 4 * rootPx;

      if (textTop >= fadeStart) {
        innerEl.style.transform = '';
        innerEl.style.opacity = '';
        innerEl.style.visibility = '';
      } else if (textTop <= fadeEnd) {
        innerEl.style.transform = 'translateY(-8px)';
        innerEl.style.opacity = '0';
        innerEl.style.visibility = 'hidden';
      } else {
        const progress = (textTop - fadeEnd) / (fadeStart - fadeEnd);
        const dy = -8 * (1 - progress);
        innerEl.style.transform = `translateY(${dy.toFixed(2)}px)`;
        innerEl.style.opacity = progress.toFixed(3);
        innerEl.style.visibility = 'visible';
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
  }, [displayProjectTitle, pathname]);

  // Escape-tast og klikk utenfor headeren for å lukke mobilmenyen
  // (uten et heldekkende lag som blokkerer touch-scrolling)
  useEffect(() => {
    if (!isMobileMenuOpen && !isCategoryMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setCategoryMenuOpenPath(null);
      }
    };
    const handleOutsideClick = (e: MouseEvent) => {
      if (!isMobileMenuOpen) return;
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleOutsideClick);
    };
  }, [isMobileMenuOpen, isCategoryMenuOpen]);

  const navLinks = [
    { name: t('work'), href: localePath('/work'), key: 'work' },
    { name: t('studio'), href: localePath('/studio'), key: 'studio' },
    { name: t('news'), href: localePath('/news'), key: 'news' },
    { name: t('contact'), href: localePath('/kontakt'), key: 'contact' },
  ];

  const isWorkIndexPage = pathname === '/work' || pathname === '/en/work';

  // Måler eksakte bredder for glidende 1px blekkstrek under aktiv kategori
  const measureCategoryInk = useCallback(() => {
    const list = categoryListRef.current;
    if (!list || list.offsetWidth === 0) return false;

    const activeBtn = categoryBtnRefs.current.get(activeCategory);
    const activeLi = activeBtn?.parentElement;
    if (!activeBtn || !activeLi) return false;

    list.style.setProperty('--ink-x', `${activeLi.offsetLeft.toFixed(2)}px`);
    list.style.setProperty('--ink-w', `${activeLi.offsetWidth.toFixed(2)}`);
    return true;
  }, [activeCategory]);

  useLayoutEffect(() => {
    if (!isWorkIndexPage || displayProjectTitle) return;

    const dock = titleRef.current;
    const list = categoryListRef.current;
    if (!dock || !list) return;

    measureCategoryInk();

    let rafId: number | null = null;
    if (dock.dataset.animated !== 'true') {
      rafId = window.requestAnimationFrame(() => {
        if (titleRef.current) {
          titleRef.current.dataset.animated = 'true';
        }
      });
    }

    const ro = new ResizeObserver(() => {
      measureCategoryInk();
    });
    ro.observe(list);

    const onResize = () => measureCategoryInk();
    window.addEventListener('resize', onResize, { passive: true });

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureCategoryInk();
      });
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [isWorkIndexPage, displayProjectTitle, locale, measureCategoryInk]);

  const workCategories: {
    key: WorkCategory;
    fullLabel: string;
    shortLabel?: string;
    fullMinBreakpointClass?: string;
    shortMaxBreakpointClass?: string;
  }[] = [
    { key: 'all', fullLabel: t('categoryAllMobile') },
    { key: 'bolig', fullLabel: t('categoryResidential') },
    { key: 'naering', fullLabel: t('categoryCommercial') },
    {
      key: 'destinasjonsutvikling',
      fullLabel: t('categoryDestination'),
      shortLabel: locale === 'en' ? 'Destination' : 'Destinasjon',
      fullMinBreakpointClass: locale === 'en' ? 'hidden min-[1640px]:inline' : 'hidden min-[1440px]:inline',
      shortMaxBreakpointClass: locale === 'en' ? 'min-[1640px]:hidden' : 'min-[1440px]:hidden',
    },
  ];

  const activeCategoryObj =
    workCategories.find((c) => c.key === activeCategory) || workCategories[0];

  const renderCategoryLabel = (cat: (typeof workCategories)[number]) => {
    if (!cat.shortLabel || !cat.fullMinBreakpointClass || !cat.shortMaxBreakpointClass) {
      return cat.fullLabel;
    }
    return (
      <>
        <span className={cat.shortMaxBreakpointClass}>{cat.shortLabel}</span>
        <span className={cat.fullMinBreakpointClass}>{cat.fullLabel}</span>
      </>
    );
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed top-0 left-0 w-full z-[9999] bg-transparent pointer-events-none flex justify-center"
        style={{ paddingTop: '1.3em' }}
      >
        {/* Mobil: ren hvit topplinje som fader synkront med menyen */}
        <div
          aria-hidden="true"
          className="md:hidden fixed top-0 left-0 right-0 -z-10 pointer-events-none bg-white"
          style={{
            height: '4.25rem',
            opacity: isMobileMenuOpen ? 1 : 0,
            transitionProperty: 'opacity',
            transitionDuration: '150ms',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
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
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className={`whitespace-nowrap leading-tight text-[1.33rem] font-normal text-black ${
                isMobileMenuOpen
                  ? 'opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto'
                  : 'opacity-100'
              }`}
            >
              Studio Tenev
            </Link>

            <nav
              id="mobile-menu"
              aria-label={locale === 'en' ? 'Mobile navigation' : 'Mobilnavigasjon'}
              className={`absolute left-0 top-0 flex md:hidden text-[1.33rem] font-normal leading-tight text-black ${
                isMobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <ul className="flex gap-[1em] leading-tight whitespace-nowrap">
                {navLinks.map((link) => {
                  const isActive =
                    pathname === link.href ||
                    pathname.startsWith(`${link.href}/`) ||
                    (link.key === 'work' &&
                      (pathname.startsWith('/projects/') || pathname.startsWith('/en/projects/')));

                  return (
                    <li
                      key={link.key}
                      style={{
                        transitionProperty: 'opacity',
                        transitionDuration: '150ms',
                        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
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

        {/* TOP CENTER: Hover-kategorimeny med ren fade på /work og /en/work (Desktop only) */}
        {isWorkIndexPage && !displayProjectTitle ? (
          <div
            ref={titleRef}
            data-open={isCategoryMenuOpen ? 'true' : 'false'}
            onMouseEnter={isCategoryMenuOpen ? openCategoryMenu : undefined}
            onMouseLeave={isCategoryMenuOpen ? scheduleCloseCategoryMenu : undefined}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                closeCategoryMenuImmediately();
              }
            }}
            className={`work-cat-dock absolute left-1/2 -translate-x-1/2 hidden xl:grid md:landscape:grid place-items-center text-[1.33rem] font-normal leading-tight text-black ${
              isCategoryMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            {/* Hvilestilstand: kun aktiv kategori midtstilt på samme baseline */}
            <div
              onMouseEnter={openCategoryMenu}
              aria-hidden={isCategoryMenuOpen}
              className="work-cat-rest col-start-1 row-start-1"
            >
              <button
                type="button"
                aria-expanded={isCategoryMenuOpen}
                aria-haspopup="true"
                aria-label={
                  locale === 'en'
                    ? `Project filter: ${activeCategoryObj.fullLabel}`
                    : `Prosjektfilter: ${activeCategoryObj.fullLabel}`
                }
                tabIndex={isCategoryMenuOpen ? -1 : 0}
                onFocus={openCategoryMenu}
                onClick={() => {
                  if (isCategoryMenuOpen) closeCategoryMenuImmediately();
                  else openCategoryMenu();
                }}
                className="work-cat-rest-btn relative cursor-pointer p-0 m-0 leading-tight bg-transparent border-0 font-normal text-black whitespace-nowrap"
              >
                {renderCategoryLabel(activeCategoryObj)}
              </button>
            </div>

            {/* Åpen tilstand: alle hovedkategorier fader inn på samme baseline */}
            <nav
              aria-label={locale === 'en' ? 'Project categories' : 'Prosjektkategorier'}
              aria-hidden={!isCategoryMenuOpen}
              className="work-cat-nav relative col-start-1 row-start-1"
            >
              <ul
                ref={categoryListRef}
                className="work-cat-list relative flex gap-[0.6em] min-[1380px]:gap-[0.75em] 2xl:gap-[1em] leading-tight whitespace-nowrap"
              >
                {workCategories.map((cat) => {
                  const isActive = activeCategory === cat.key;

                  return (
                    <li
                      key={cat.key}
                      data-active={isActive ? 'true' : 'false'}
                      className="work-cat-item"
                    >
                      <button
                        ref={(el) => {
                          if (el) categoryBtnRefs.current.set(cat.key, el);
                          else categoryBtnRefs.current.delete(cat.key);
                        }}
                        type="button"
                        aria-pressed={isActive}
                        tabIndex={isCategoryMenuOpen ? 0 : -1}
                        onClick={() => setCategory(cat.key)}
                        className="work-cat-btn relative cursor-pointer p-0 m-0 leading-tight bg-transparent border-0 font-normal text-black"
                      >
                        {renderCategoryLabel(cat)}
                      </button>
                    </li>
                  );
                })}

                {/* Glidende 1px blekkstrek under aktiv kategori */}
                <span aria-hidden="true" className="work-cat-ink" />
              </ul>
            </nav>
          </div>
        ) : displayProjectTitle ? (
          <div
            ref={projectTitleOuterRef}
            className="absolute left-1/2 -translate-x-1/2 hidden xl:block pointer-events-none"
          >
            <div
              ref={projectTitleInnerRef}
              className="text-[1.33rem] font-normal leading-tight text-black whitespace-nowrap max-w-[min(36rem,calc(100vw-38rem))] truncate"
            >
              {typeof displayProjectTitle === 'string'
                ? renderTypography(displayProjectTitle, locale === 'en' ? 'en-GB' : 'nb')
                : displayProjectTitle}
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}
