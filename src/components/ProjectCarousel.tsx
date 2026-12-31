'use client';

import React, { useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Link from 'next/link';
import SanityImage, { SanityHotspot } from './SanityImage';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatTypography } from '@/utils/typography';
import { useWorkCategory } from '@/context/WorkCategoryContext';
import {
  NUDGE_INITIAL_DELAY_MS,
  NUDGE_KEYS,
  hasSeenNudgeRecently,
  markNudgeSeen,
  playCarouselNudge,
} from '@/utils/carouselNudge';

export interface ProjectCarouselItem {
  _id: string;
  title: string;
  titleEn?: string;
  slug?: string;
  hasProjectPage?: boolean;
  category?: string;
  coverImage?: string;
  coverImageAlt?: string;
  image?: {
    url: string;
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
  };
}

interface ProjectCarouselProps {
  items: ProjectCarouselItem[];
}

const LAST_WORK_PROJECT_KEY = 'st_last_work_project';

function getSlideIndexForProject(
  displayItems: ProjectCarouselItem[],
  isTwoItems: boolean,
  targetKey: string | null | undefined
): number {
  const fallback = isTwoItems ? 1 : 0;
  if (!targetKey) return fallback;
  const idx = displayItems.findIndex(
    (it) => it._id === targetKey || it.slug === targetKey
  );
  if (idx === -1) return fallback;
  if (isTwoItems) return idx === 0 ? 1 : 2;
  return idx;
}

function saveLastWorkProject(item: Pick<ProjectCarouselItem, '_id' | 'slug'>) {
  try {
    window.sessionStorage.setItem(LAST_WORK_PROJECT_KEY, item.slug || item._id);
  } catch {
    // ignorer lagringsfeil
  }
}

/**
 * Karusellvisning for prosjekter på /work.
 * Ved kun 2 prosjekter dupliseres prosjekt 2 slik at det vises både før og etter prosjekt 1 [B, A, B, A, B, A, B, A].
 */
function ProjectCarouselInner({
  displayItems,
}: {
  displayItems: ProjectCarouselItem[];
}) {
  const { locale, localePath } = useLanguage();
  const isOneItem = displayItems.length === 1;
  const isTwoItems = displayItems.length === 2;

  // Bygger sekvens for uendelig loop ved flere prosjekter
  const infiniteItems = React.useMemo(() => {
    if (isOneItem) {
      return [displayItems[0]];
    }
    if (isTwoItems) {
      const [A, B] = displayItems;
      return [B, A, B, A, B, A, B, A];
    }
    let repeated = [...displayItems];
    while (repeated.length < 8) {
      repeated = [...repeated, ...displayItems];
    }
    return repeated;
  }, [displayItems, isOneItem, isTwoItems]);

  const startIndex = isTwoItems ? 1 : 0;

  const [emblaRef, emblaApi] = useEmblaCarousel({
    startIndex,
    loop: !isOneItem,
    watchDrag: (_embla, evt) => {
      if (isOneItem) return false;
      // Slå av Embla drag på mus slik at klikk/hold på bildene ikke avbryter eller fryser animasjonen
      if (evt.type === 'mousedown') return false;
      if ('pointerType' in evt && (evt as PointerEvent).pointerType === 'mouse') return false;
      return true;
    },
    align: 'center',
    skipSnaps: false,
    duration: 18, // Rask og responsiv rulling uten forsinkelse
  });

  // FLIP (First, Last, Invert, Play) kort-shuffling for karusellbilder
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevCardPositions = useRef<Map<string, number>>(new Map());
  const prevDisplayItemsRef = useRef<ProjectCarouselItem[] | null>(null);
  const restoredProjectKeyRef = useRef<string | null | undefined>(undefined);
  const restoredAtRef = useRef<number>(0);

  // Hjelpefunksjon for å lagre nåværende skjermposisjon (X) for hvert prosjekt
  const captureCardPositions = useCallback(() => {
    const map = new Map<string, number>();
    const screenCenter = window.innerWidth / 2;

    cardRefs.current.forEach((el, key) => {
      const id = key.substring(0, key.lastIndexOf('-'));
      const rect = el.getBoundingClientRect();

      // Ta vare på posisjonen som er nærmest midten av skjermen for hvert unike prosjekt
      if (!map.has(id)) {
        map.set(id, rect.left);
      } else {
        const currentSavedLeft = map.get(id)!;
        if (Math.abs(rect.left - screenCenter) < Math.abs(currentSavedLeft - screenCenter)) {
          map.set(id, rect.left);
        }
      }
    });
    return map;
  }, []);

  // Oppdater posisjonene kontinuerlig når brukeren blar i karusellen
  useEffect(() => {
    if (!emblaApi) return;
    const save = () => {
      prevCardPositions.current = captureCardPositions();
    };
    save();
    emblaApi.on('select', save);
    emblaApi.on('settle', save);
    return () => {
      emblaApi.off('select', save);
      emblaApi.off('settle', save);
    };
  }, [emblaApi, captureCardPositions]);

  // Når kategorien endres: sentrer første bilde umiddelbart, og la kortene skli (shuffle) på plass
  useLayoutEffect(() => {
    if (!emblaApi) return;

    const isInitialOrStrictRemount =
      prevDisplayItemsRef.current === null || prevDisplayItemsRef.current === displayItems;

    if (isInitialOrStrictRemount) {
      if (restoredProjectKeyRef.current === undefined) {
        let saved: string | null = null;
        try {
          saved = window.sessionStorage.getItem(LAST_WORK_PROJECT_KEY);
          if (saved) {
            window.sessionStorage.removeItem(LAST_WORK_PROJECT_KEY);
          }
        } catch {
          // ignorer lagringsfeil
        }
        restoredProjectKeyRef.current = saved;
        if (saved) {
          restoredAtRef.current = Date.now();
        }
      }

      prevDisplayItemsRef.current = displayItems;
      const resolvedStartIndex = getSlideIndexForProject(
        displayItems,
        isTwoItems,
        restoredProjectKeyRef.current
      );
      emblaApi.reInit({ startIndex: resolvedStartIndex });
      prevCardPositions.current = captureCardPositions();

      // Samme sideveis «shuffle»-inngang når man returnerer fra en prosjektside på desktop eller liggende iPad
      const isDesktopOrLandscapeTablet =
        typeof window !== 'undefined' &&
        (window.innerWidth >= 1280 ||
          (window.innerWidth >= 768 && window.innerWidth > window.innerHeight));
      if (
        isDesktopOrLandscapeTablet &&
        !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
        window.sessionStorage.getItem('st_returning_from_project') === '1'
      ) {
        window.sessionStorage.removeItem('st_returning_from_project');
        const screenCenter = window.innerWidth / 2;
        const enterEls: HTMLDivElement[] = [];

        cardRefs.current.forEach((el, key) => {
          const rect = el.getBoundingClientRect();
          const cardCenter = rect.left + rect.width / 2;
          // Hold det midtstilte prosjektbildet i ro slik at overgangen føles stødig
          if (
            Math.abs(cardCenter - screenCenter) < rect.width * 0.45 &&
            key.endsWith(`-${resolvedStartIndex}`)
          ) {
            return;
          }
          const isRight = cardCenter >= screenCenter;
          el.style.transform = `translateX(${isRight ? 120 : -120}px)`;
          el.style.transition = 'none';
          enterEls.push(el);
        });

        if (enterEls.length > 0) {
          const enterAnimId = requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              enterEls.forEach((el) => {
                el.style.transition = 'transform 320ms cubic-bezier(0.2, 0, 0, 1)';
                el.style.transform = 'translateX(0)';
              });
            });
          });
          const enterCleanup = setTimeout(() => {
            enterEls.forEach((el) => {
              el.style.transform = '';
              el.style.transition = '';
            });
            prevCardPositions.current = captureCardPositions();
          }, 360);
          return () => {
            cancelAnimationFrame(enterAnimId);
            clearTimeout(enterCleanup);
          };
        }
      }
      return;
    }

    prevDisplayItemsRef.current = displayItems;

    // Hvis kategorien nettopp synkroniserte rett etter retur fra et prosjekt (f.eks. klikk på «Arbeid»),
    // behold det husket prosjektet i sentrum i stedet for å hoppe til første prosjekt.
    const isImmediateReturnSync =
      Boolean(restoredProjectKeyRef.current) && Date.now() - restoredAtRef.current < 350;
    const targetStartIndex = isImmediateReturnSync
      ? getSlideIndexForProject(displayItems, isTwoItems, restoredProjectKeyRef.current)
      : startIndex;
    if (!isImmediateReturnSync) {
      restoredProjectKeyRef.current = null;
    }

    // 1. Sentrer umiddelbart første bilde i den nye kategorien (eller husket prosjekt ved retur)
    emblaApi.reInit({ startIndex: targetStartIndex });

    // 2. Mål nye posisjoner og regn ut deltaX
    const oldPositions = prevCardPositions.current;
    const toAnimate: { el: HTMLDivElement; deltaX: number; isNew: boolean }[] = [];

    cardRefs.current.forEach((el, key) => {
      const id = key.substring(0, key.lastIndexOf('-'));
      const newRect = el.getBoundingClientRect();
      const oldLeft = oldPositions.get(id);

      if (oldLeft !== undefined) {
        const deltaX = oldLeft - newRect.left;
        if (Math.abs(deltaX) > 1) {
          toAnimate.push({ el, deltaX, isNew: false });
        }
      } else {
        // Nytt kort som sklir inn fra siden
        const isRight = newRect.left >= window.innerWidth / 2;
        toAnimate.push({ el, deltaX: isRight ? 120 : -120, isNew: true });
      }
    });

    // 3. Invert: Sett kortene til gammel posisjon før tegning
    toAnimate.forEach(({ el, deltaX }) => {
      el.style.transform = `translateX(${deltaX}px)`;
      el.style.transition = 'none';
    });

    // 4. Play: La kortene skli raskt og mykt inn på sine nye plasser (100% full styrke, kun ren horisontal bevegelse)
    const animId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toAnimate.forEach(({ el }) => {
          el.style.transition = 'transform 320ms cubic-bezier(0.2, 0, 0, 1)';
          el.style.transform = 'translateX(0)';
        });
      });
    });

    // 5. Rydd opp etter fullført animasjon
    const cleanupTimer = setTimeout(() => {
      toAnimate.forEach(({ el }) => {
        el.style.transform = '';
        el.style.transition = '';
      });
      prevCardPositions.current = captureCardPositions();
    }, 350);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(cleanupTimer);
    };
  }, [displayItems, emblaApi, startIndex, isTwoItems, captureCardPositions]);

  const [hoveredRole, setHoveredRole] = React.useState<'prev' | 'center' | 'next' | 'default'>('center');
  const lastPointerXRef = React.useRef<number | null>(null);
  const lastPointerYRef = React.useRef<number | null>(null);
  const isScrollingRef = React.useRef(false);
  const scrollDirectionRef = React.useRef<'prev' | 'next' | null>(null);
  const browseLockRef = React.useRef<{
    direction: 'prev' | 'next';
    anchorX: number;
    anchorY: number;
  } | null>(null);
  const bandRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Finner bildet som faktisk er nærmest midten av skjermen akkurat nå
  const getActiveCenterSlide = useCallback(() => {
    if (!emblaApi) return null;
    const slideNodes = emblaApi.slideNodes();
    if (!slideNodes || slideNodes.length === 0) return null;

    const viewportCenter = window.innerWidth / 2;
    let closestNode: HTMLElement | null = null;
    let minDiff = Infinity;

    slideNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      const nodeCenter = rect.left + rect.width / 2;
      const diff = Math.abs(nodeCenter - viewportCenter);
      if (diff < minDiff) {
        minDiff = diff;
        closestNode = node as HTMLElement;
      }
    });

    if (!closestNode) return null;
    const imgBox = ((closestNode as HTMLElement).querySelector('.relative.w-full.overflow-hidden') || closestNode) as HTMLElement;
    const rect = imgBox.getBoundingClientRect();

    return {
      rect,
      diff: minDiff,
      isNearCenter: minDiff < 35, // innen 35px fra midten betyr at bildet visuelt er i fokus
    };
  }, [emblaApi]);

  const updateCursorRole = useCallback(
    (clientX: number, clientY: number, force = false) => {
      lastPointerXRef.current = clientX;
      lastPointerYRef.current = clientY;

      // Pil (<, >) og kryss (+) skal KUN vises når musen er innenfor det horisontale båndet
      // hvor karusellbildene ligger. Utenfor (over, under, og på caption) vises kun standardpeker.
      if (!bandRef.current) return;
      const bandRect = bandRef.current.getBoundingClientRect();
      const isInsideBand = clientY >= bandRect.top && clientY <= bandRect.bottom;

      if (!isInsideBand) {
        browseLockRef.current = null;
        setHoveredRole('default');
        return;
      }

      // Intensjonslås mens man blar: beholder pilretningen selv om et bredere bilde
      // glir inn under musepekeren, helt til brukeren aktivt beveger musen (> 8px).
      if (browseLockRef.current) {
        const movedDist = Math.hypot(
          clientX - browseLockRef.current.anchorX,
          clientY - browseLockRef.current.anchorY
        );
        if (movedDist <= 8) {
          setHoveredRole(browseLockRef.current.direction);
          return;
        }
        // Brukeren beveget musen aktivt: slipp både bla-låsen og settle-ventingen umiddelbart
        browseLockRef.current = null;
        isScrollingRef.current = false;
        scrollDirectionRef.current = null;
      }

      const centerInfo = getActiveCenterSlide();
      const centerRect = centerInfo ? centerInfo.rect : null;

      // Mens karusellen fortsatt er midt i selve forflytningen (ikke nær midten ennå),
      // beholder vi pilretningen så pekeren ikke flimrer — men så snart bildet er visuelt
      // på plass (isNearCenter), bytter den umiddelbart uten å vente på Emblas settle-hale.
      if (!force && isScrollingRef.current && scrollDirectionRef.current) {
        if (centerInfo?.isNearCenter) {
          isScrollingRef.current = false;
          scrollDirectionRef.current = null;
        } else {
          setHoveredRole(scrollDirectionRef.current);
          return;
        }
      }

      if (isOneItem) {
        if (centerRect && clientX >= centerRect.left && clientX <= centerRect.right) {
          setHoveredRole('center');
        } else {
          setHoveredRole('default');
        }
        return;
      }

      if (centerRect) {
        if (clientX < centerRect.left) {
          setHoveredRole('prev');
        } else if (clientX > centerRect.right) {
          setHoveredRole('next');
        } else {
          setHoveredRole('center');
        }
      } else {
        const mid = window.innerWidth / 2;
        if (clientX < mid - 200) setHoveredRole('prev');
        else if (clientX > mid + 200) setHoveredRole('next');
        else setHoveredRole('center');
      }
    },
    [getActiveCenterSlide, isOneItem]
  );

  const scrollPrev = useCallback(() => {
    if (!emblaApi) return;
    const engine = emblaApi.internalEngine();
    if (engine) engine.scrollBody.useDuration(18).useFriction(0.78);
    isScrollingRef.current = true;
    scrollDirectionRef.current = 'prev';
    setHoveredRole('prev');
    emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (!emblaApi) return;
    const engine = emblaApi.internalEngine();
    if (engine) engine.scrollBody.useDuration(18).useFriction(0.78);
    isScrollingRef.current = true;
    scrollDirectionRef.current = 'next';
    setHoveredRole('next');
    emblaApi.scrollNext();
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    const onSettle = () => {
      isScrollingRef.current = false;
      scrollDirectionRef.current = null;
      if (lastPointerXRef.current !== null && lastPointerYRef.current !== null) {
        updateCursorRole(lastPointerXRef.current, lastPointerYRef.current, true);
      }
    };

    emblaApi.on('settle', onSettle);

    return () => {
      emblaApi.off('settle', onSettle);
    };
  }, [emblaApi, updateCursorRole]);

  // Oppdater peker-rolle hvis siden rulles vertikalt
  useEffect(() => {
    const handleScroll = () => {
      if (lastPointerXRef.current !== null && lastPointerYRef.current !== null) {
        updateCursorRole(lastPointerXRef.current, lastPointerYRef.current);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [updateCursorRole]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(activeTag)) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        scrollPrev();
      } else if (e.key === 'ArrowRight') {
        scrollNext();
      } else if (e.key === 'ArrowDown') {
        const listEl = document.getElementById('project-list');
        if (listEl) {
          const listTop = listEl.getBoundingClientRect().top + window.scrollY;
          if (window.scrollY < listTop - 10) {
            e.preventDefault();
            listEl.scrollIntoView({ behavior: 'smooth' });
          }
        }
      } else if (e.key === 'ArrowUp') {
        const listEl = document.getElementById('project-list');
        const listTop = listEl ? listEl.getBoundingClientRect().top + window.scrollY : Infinity;
        if (window.scrollY > 0 && window.scrollY <= listTop + 40) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [scrollPrev, scrollNext]);

  // Web-standard wheel gesture handler over karusellen
  useEffect(() => {
    if (!emblaApi) return;

    const targetNode = containerRef.current;
    if (!targetNode) return;

    let scrollTimeout: ReturnType<typeof setTimeout> | null = null;
    let lastWheelTime = 0;

    const handleWheel = (e: WheelEvent) => {
      let dx = e.deltaX;
      let dy = e.deltaY;

      if (e.deltaMode === 1) {
        dx *= 24;
        dy *= 24;
      } else if (e.deltaMode === 2) {
        dx *= window.innerWidth;
        dy *= window.innerHeight;
      }

      const isShiftScroll = e.shiftKey && Math.abs(dy) > Math.abs(dx);
      const horizontalDelta = isShiftScroll ? dy : dx;

      if (!isShiftScroll && Math.abs(dx) <= Math.abs(dy) * 1.15) {
        return;
      }

      if (Math.abs(horizontalDelta) < 0.5) return;

      e.preventDefault();

      const engine = emblaApi.internalEngine();
      if (!engine) return;

      // Tradisjonelt rullehjul med fysiske klikk / Shift+rullehjul
      const isDiscreteWheel = isShiftScroll || e.deltaMode !== 0;

      if (isDiscreteWheel) {
        const now = Date.now();
        if (now - lastWheelTime > 120) {
          lastWheelTime = now;
          isScrollingRef.current = true;
          scrollDirectionRef.current = horizontalDelta > 0 ? 'next' : 'prev';
          engine.scrollBody.useDuration(22).useFriction(0.72);
          if (horizontalDelta > 0) {
            emblaApi.scrollNext();
          } else {
            emblaApi.scrollPrev();
          }
        }
        return;
      }

      // Kontinuerlig rulling (Magic Mouse og Trackpad):
      // Følg bevegelsen og momentum 1:1 uten forsinkelse eller motstand,
      // og la brukeren rulle fritt over så mange prosjekter de ønsker.
      isScrollingRef.current = true;
      scrollDirectionRef.current = horizontalDelta > 0 ? 'next' : 'prev';

      engine.scrollBody.useDuration(0).useFriction(0);
      engine.animation.start();
      engine.target.add(-horizontalDelta);

      // Først når rullingen og momentumet har stoppet helt opp,
      // låses og sentreres karusellen mykt og behagelig til nærmeste prosjektbilde.
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        engine.scrollBody.useDuration(22).useFriction(0.72);
        engine.scrollTo.distance(0, true);
      }, 140);
    };

    targetNode.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      targetNode.removeEventListener('wheel', handleWheel);
      if (scrollTimeout) clearTimeout(scrollTimeout);
    };
  }, [emblaApi]);

  const pointerStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const didDragRef = React.useRef(false);
  const hasNavigatedOnPointerDownRef = React.useRef(false);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      pointerStartRef.current = { x: e.clientX, y: e.clientY };
      didDragRef.current = false;
      hasNavigatedOnPointerDownRef.current = false;

      // Pil og navigasjon er KUN aktiv hvis trykket skjer innenfor det horisontale båndet
      if (!bandRef.current) return;
      const bandRect = bandRef.current.getBoundingClientRect();
      const isInsideBand = e.clientY >= bandRect.top && e.clientY <= bandRect.bottom;
      if (!isInsideBand) return;

      // Hvis brukeren trykker med mus (og ikke touch):
      // Naviger umiddelbart til neste/forrige fokusbilde og lås bla-retningen til musen flyttes.
      const isMouse = e.pointerType === 'mouse' || (!e.pointerType && e.button === 0);
      if (isMouse && e.button === 0 && !isOneItem) {
        const activeRole = browseLockRef.current?.direction ?? hoveredRole;
        if (activeRole === 'prev') {
          hasNavigatedOnPointerDownRef.current = true;
          browseLockRef.current = {
            direction: 'prev',
            anchorX: e.clientX,
            anchorY: e.clientY,
          };
          scrollPrev();
        } else if (activeRole === 'next') {
          hasNavigatedOnPointerDownRef.current = true;
          browseLockRef.current = {
            direction: 'next',
            anchorX: e.clientX,
            anchorY: e.clientY,
          };
          scrollNext();
        }
      }
    },
    [hoveredRole, isOneItem, scrollPrev, scrollNext]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 6 || dy > 6) {
      didDragRef.current = true;
    }
  }, []);

  const handlePointerUp = useCallback(() => {
    pointerStartRef.current = null;
    setTimeout(() => {
      hasNavigatedOnPointerDownRef.current = false;
    }, 80);
  }, []);

  const handleBandClick = useCallback(
    (e: React.MouseEvent) => {
      if (didDragRef.current || hasNavigatedOnPointerDownRef.current) {
        e.preventDefault();
        didDragRef.current = false;
        return;
      }

      if (isOneItem || !emblaApi) return;

      // Klikk er KUN aktivt innenfor det horisontale båndet
      if (!bandRef.current) return;
      const bandRect = bandRef.current.getBoundingClientRect();
      const isInsideBand = e.clientY >= bandRect.top && e.clientY <= bandRect.bottom;
      if (!isInsideBand) return;

      // Håndterer klikk på det blanke feltet utenfor bildene innenfor båndet
      if (hoveredRole === 'prev') {
        e.preventDefault();
        scrollPrev();
      } else if (hoveredRole === 'next') {
        e.preventDefault();
        scrollNext();
      }
    },
    [emblaApi, hoveredRole, isOneItem, scrollPrev, scrollNext]
  );

  const cursorClass =
    hoveredRole === 'prev'
      ? 'cursor-carousel-prev'
      : hoveredRole === 'next'
      ? 'cursor-carousel-next'
      : hoveredRole === 'center'
      ? 'cursor-carousel-center'
      : 'cursor-default';

  const nudgeWrapperRef = useRef<HTMLDivElement>(null);
  const nudgeAnimRef = useRef<Animation | null>(null);
  const nudgeCancelledRef = useRef(false);

  const cancelNudge = useCallback(() => {
    nudgeCancelledRef.current = true;
    if (nudgeAnimRef.current) {
      nudgeAnimRef.current.cancel();
      nudgeAnimRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isOneItem || typeof window === 'undefined') return;
    if (window.innerWidth < 768) return;
    if (hasSeenNudgeRecently(NUDGE_KEYS.workCarousel)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      markNudgeSeen(NUDGE_KEYS.workCarousel);
      return;
    }

    nudgeCancelledRef.current = false;
    const timer = setTimeout(() => {
      if (nudgeCancelledRef.current) return;
      const el = containerRef.current;
      const wrapper = nudgeWrapperRef.current;
      if (!el || !wrapper) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      markNudgeSeen(NUDGE_KEYS.workCarousel);
      const anim = playCarouselNudge(wrapper);
      if (anim) {
        nudgeAnimRef.current = anim;
        anim.onfinish = () => {
          nudgeAnimRef.current = null;
        };
      }
    }, NUDGE_INITIAL_DELAY_MS);

    return () => {
      clearTimeout(timer);
      nudgeAnimRef.current?.cancel();
      nudgeAnimRef.current = null;
    };
  }, [isOneItem]);

  return (
    <div
      ref={containerRef}
      onPointerMove={(e) => {
        handlePointerMove(e);
        updateCursorRole(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        lastPointerXRef.current = null;
        lastPointerYRef.current = null;
        browseLockRef.current = null;
        setHoveredRole('default');
      }}
      className="w-full bg-white carousel-hero-container work-carousel-hero carousel-tablet-view overflow-hidden relative select-none cursor-default"
    >
      {/* Det horisontale båndet med bildene hvor pil (<, >) og kryss (+) er aktivt */}
      <div
        ref={bandRef}
        onPointerDown={(e) => {
          cancelNudge();
          handlePointerDown(e);
        }}
        onPointerUp={handlePointerUp}
        onClick={(e) => {
          cancelNudge();
          handleBandClick(e);
        }}
        className={`relative w-full h-[var(--carousel-h)] carousel-band ${cursorClass}`}
        style={{ height: 'var(--carousel-h)' }}
      >
        <div ref={nudgeWrapperRef} style={{ willChange: 'transform', height: 'var(--carousel-h)' }}>
        <div className="embla overflow-visible h-[var(--carousel-h)]" style={{ height: 'var(--carousel-h)' }} ref={emblaRef}>
          <div className="embla__container flex touch-pan-y items-start h-[var(--carousel-h)]" style={{ height: 'var(--carousel-h)' }}>
            {infiniteItems.map((item, index) => {
              const imgUrl = item.coverImage || item.image?.url;
              const aspectRatio = item.image?.aspectRatio || 1.4;
              const linkHref =
                item.hasProjectPage !== false && item.slug
                  ? localePath(`/work/${item.slug}`)
                  : localePath(`/work#project-${item._id}`);
              const displayTitle = locale === 'en' && item.titleEn ? item.titleEn : item.title;
              const isInitialSlide = index === startIndex;
              const isSecondaryVisible =
                index === startIndex + 1 ||
                index === (startIndex - 1 >= 0 ? startIndex - 1 : infiniteItems.length - 1);

              return (
                <div
                  key={`${item._id}-${index}`}
                  className={`embla__slide flex-none relative min-w-0 select-none mr-8 md:mr-[calc(7vw+3.5rem)] h-[var(--carousel-h)] ${cursorClass}`}
                  style={
                    {
                      '--aspect': aspectRatio,
                      width: `calc(var(--carousel-h) * ${aspectRatio})`,
                      height: 'var(--carousel-h)',
                    } as React.CSSProperties
                  }
                >
                  <div
                    ref={(el) => {
                      if (el) cardRefs.current.set(`${item._id}-${index}`, el);
                      else cardRefs.current.delete(`${item._id}-${index}`);
                    }}
                    className="w-full h-full will-change-transform relative carousel-card"
                  >
                    {/* Bilde-lenke (aktivt område med karusell-peker) */}
                    <Link
                      href={linkHref}
                      prefetch={true}
                      onClick={(e) => {
                        if (didDragRef.current || hasNavigatedOnPointerDownRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }

                        // På touch-enheter skal trykk på et bilde alltid gå rett til prosjektet (ikke blokkeres av mus-hover-rolle)
                        const isCoarsePointer =
                          typeof window !== 'undefined' &&
                          window.matchMedia?.('(pointer: coarse)').matches;
                        const activeRole = browseLockRef.current?.direction ?? hoveredRole;
                        if (
                          !isCoarsePointer &&
                          (isScrollingRef.current || browseLockRef.current || activeRole !== 'center')
                        ) {
                          e.preventDefault();
                          e.stopPropagation();

                          if (activeRole === 'prev') {
                            scrollPrev();
                          } else if (activeRole === 'next') {
                            scrollNext();
                          }
                          return;
                        }

                        saveLastWorkProject(item);
                      }}
                      className={`block w-full h-full group relative ${cursorClass}`}
                      draggable={false}
                    >
                      <div
                        className={`relative w-full overflow-hidden bg-transparent carousel-image-container ${cursorClass}`}
                        style={{ height: 'var(--carousel-h)' }}
                      >
                        {imgUrl && (
                          item.mobileImage?.url && item.mobileImage.url !== imgUrl ? (
                            <>
                              <SanityImage
                                src={item.mobileImage.url}
                                alt={item.mobileImage.alt || item.coverImageAlt || displayTitle}
                                fill
                                lqip={item.mobileImage.lqip}
                                hotspot={item.mobileImage.hotspot}
                                loading={isInitialSlide || isSecondaryVisible ? 'eager' : 'lazy'}
                                fetchPriority={isInitialSlide ? 'high' : undefined}
                                quality={85}
                                className="md:hidden object-cover select-none pointer-events-none"
                                sizes="(max-width: 768px) 100vw, 1px"
                                draggable={false}
                              />
                              <SanityImage
                                src={imgUrl}
                                alt={item.coverImageAlt || displayTitle}
                                fill
                                lqip={item.image?.lqip}
                                hotspot={item.image?.hotspot}
                                loading={isInitialSlide || isSecondaryVisible ? 'eager' : 'lazy'}
                                fetchPriority={isInitialSlide ? 'high' : undefined}
                                quality={85}
                                className="hidden md:block object-cover select-none pointer-events-none"
                                sizes="(max-width: 1280px) 100vw, 85vw"
                                draggable={false}
                              />
                            </>
                          ) : (
                            <SanityImage
                              src={imgUrl}
                              alt={item.coverImageAlt || displayTitle}
                              fill
                              lqip={item.image?.lqip}
                              hotspot={item.image?.hotspot}
                              loading={isInitialSlide || isSecondaryVisible ? 'eager' : 'lazy'}
                              fetchPriority={isInitialSlide ? 'high' : undefined}
                              quality={85}
                              className="object-cover select-none pointer-events-none"
                              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 100vw, 85vw"
                              draggable={false}
                            />
                          )
                        )}
                      </div>
                    </Link>

                    {/* Prosjekttekst / caption under bildet - alltid vanlig pointer uten pil/kryss */}
                    <div className="absolute top-full left-0 right-0 mt-3 carousel-caption cursor-default select-none pointer-events-auto">
                      <Link
                        href={linkHref}
                        prefetch={true}
                        onClick={(e) => {
                          if (didDragRef.current) {
                            e.preventDefault();
                            e.stopPropagation();
                            return;
                          }
                          saveLastWorkProject(item);
                        }}
                        className="inline-block max-w-full text-black text-[1.125rem] font-normal leading-tight truncate hover:underline underline-offset-4 decoration-1 cursor-pointer"
                      >
                        {formatTypography(displayTitle, locale === 'en' ? 'en-GB' : 'nb')}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

export default function ProjectCarousel({ items }: ProjectCarouselProps) {
  const { activeCategory } = useWorkCategory();

  // Filtrerer unike prosjekter basert på aktiv kategori
  const displayItems = React.useMemo(() => {
    const categoryFiltered =
      activeCategory === 'all'
        ? items
        : items.filter((item) => item.category?.toLowerCase() === activeCategory.toLowerCase());

    const valid = categoryFiltered.filter((item) => item.coverImage || item.image?.url);

    const seen = new Set<string>();
    const result: ProjectCarouselItem[] = [];
    for (const item of valid) {
      if (!seen.has(item._id)) {
        seen.add(item._id);
        result.push(item);
      }
    }
    return result;
  }, [items, activeCategory]);

  if (!displayItems || displayItems.length === 0) return null;

  return <ProjectCarouselInner displayItems={displayItems} />;
}
