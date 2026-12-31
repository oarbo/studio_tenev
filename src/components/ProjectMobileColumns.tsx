'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ProjectMobileColumnsProps {
  col1: React.ReactNode;
  col2: React.ReactNode;
  col3?: React.ReactNode;
  footer: React.ReactNode;
}

const SWIPE_NUDGE_STORAGE_KEY = 'st_project_swipe_nudge_seen_at';
const NUDGE_RESET_MS = 24 * 60 * 60 * 1000; // 24 timer
const NUDGE_INITIAL_DELAY_MS = 1100; // 1.1s pause før nudge (gir bildet tid til å sette seg)

function hasSeenNudgeRecently(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return false;
    const timestamp = Number(raw);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return false;
    return Date.now() - timestamp < NUDGE_RESET_MS;
  } catch {
    return false;
  }
}

function markNudgeSeen(key: string): void {
  try {
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    // ignorer lagringsfeil
  }
}

/**
 * 2- eller 3-kolonners mobilvisning med horisontal scroll-snap og uavhengig
 * vertikal scrolling i hver kolonne (desktop >= 768px berøres ikke).
 *
 * - Ingen synlig indikator: første gang brukeren åpner et prosjekt (resettes etter 24 timer)
 *   gis en rolig «nudge» mot venstre som antyder horisontal sveiping.
 * - Tidsstempel lagres først når animasjonen faktisk starter og elementet er synlig.
 */
export default function ProjectMobileColumns({
  col1,
  col2,
  col3,
  footer,
}: ProjectMobileColumnsProps) {
  const [nudgeX, setNudgeX] = useState(0);
  const [nudgeTransition, setNudgeTransition] = useState<string>('none');
  const cancelledRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const columns: { key: string; node: React.ReactNode }[] = [
    { key: 'media', node: col1 },
    { key: 'text', node: col2 },
    ...(col3 ? [{ key: 'drawings', node: col3 }] : []),
  ];

  const hasMultipleColumns = columns.length > 1;

  useEffect(() => {
    if (!hasMultipleColumns || typeof window === 'undefined') return;
    if (hasSeenNudgeRecently(SWIPE_NUDGE_STORAGE_KEY)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      markNudgeSeen(SWIPE_NUDGE_STORAGE_KEY);
      return;
    }

    cancelledRef.current = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    // 1. Vent til siden og hero-bildet har satt seg, gi deretter en rolig nudge mot venstre
    timers.push(
      setTimeout(() => {
        if (cancelledRef.current) return;
        const el = containerRef.current;
        // Hopp over hvis mobilkolonnene er skjult (f.eks. på desktop eller liggende nettbrett)
        if (!el || el.offsetParent === null) return;

        markNudgeSeen(SWIPE_NUDGE_STORAGE_KEY);
        setNudgeTransition('transform 460ms cubic-bezier(0.22, 1, 0.36, 1)');
        setNudgeX(-36);

        // 2. Gli rolig tilbake uten voldsom sprett
        timers.push(
          setTimeout(() => {
            if (cancelledRef.current) return;
            setNudgeTransition('transform 620ms cubic-bezier(0.22, 1, 0.36, 1)');
            setNudgeX(0);

            // 3. Rydd opp inline transition etter at animasjonen er ferdig
            timers.push(
              setTimeout(() => {
                if (!cancelledRef.current) {
                  setNudgeTransition('none');
                }
              }, 660)
            );
          }, 620)
        );
      }, NUDGE_INITIAL_DELAY_MS)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [hasMultipleColumns]);

  const cancelNudge = () => {
    if (!cancelledRef.current && nudgeX !== 0) {
      cancelledRef.current = true;
      setNudgeTransition('none');
      setNudgeX(0);
    } else {
      cancelledRef.current = true;
    }
  };

  return (
    <div
      ref={containerRef}
      className="md:landscape:hidden xl:hidden relative w-full h-[100dvh] bg-white"
    >
      <div
        onTouchStart={cancelNudge}
        onPointerDown={cancelNudge}
        className="w-full h-[100dvh] flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {columns.map((col) => (
          <div
            key={col.key}
            className="w-screen min-w-full shrink-0 h-[100dvh] overflow-y-auto overflow-x-hidden snap-start snap-always overscroll-y-contain flex flex-col justify-between bg-white"
            style={{
              transform: nudgeX !== 0 ? `translate3d(${nudgeX}px, 0, 0)` : undefined,
              transition: nudgeTransition !== 'none' ? nudgeTransition : undefined,
            }}
          >
            <div className="w-full flex flex-col pt-[4.25rem]">
              {col.node}
            </div>
            <div className="w-full shrink-0 pt-mobile-module-gap pb-8">
              {footer}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
