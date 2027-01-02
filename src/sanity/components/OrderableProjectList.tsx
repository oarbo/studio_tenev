'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Flex,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  Spinner,
  Stack,
  Text,
  TextInput,
} from '@sanity/ui';
import { useClient } from 'sanity';
import { useRouter } from 'sanity/router';
import { usePaneRouter } from 'sanity/structure';
import { apiVersion } from '../env';
import { withSanityImageParams } from '@/utils/sanityImage';

const PROJECT_ORDER_ID = 'projectOrder';

interface RawProjectDoc {
  _id: string;
  _updatedAt: string;
  _createdAt: string;
  title?: string;
  startYear?: number;
  completionYear?: number;
  buildYear?: number;
  trashed?: boolean;
  thumbnailUrl?: string;
}

interface MergedProjectItem {
  baseId: string;
  title: string;
  year: string;
  sortYear: number;
  thumbnailUrl?: string;
  hasPublished: boolean;
  hasDraft: boolean;
  latestUpdatedAt: string;
  publishedUpdatedAt?: string;
  createdAt: string;
}

function formatYear(doc: Pick<RawProjectDoc, 'startYear' | 'completionYear' | 'buildYear'>): string {
  if (doc.startYear && doc.completionYear) {
    const s = doc.startYear.toString();
    const e = doc.completionYear.toString();
    if (s === e) return s;
    if (s.length === 4 && e.length === 4 && s.slice(0, 2) === e.slice(0, 2)) {
      return `${s}–${e.slice(-2)}`;
    }
    return `${s}–${e}`;
  }
  if (doc.startYear) return doc.startYear.toString();
  if (doc.completionYear) return doc.completionYear.toString();
  if (doc.buildYear) return doc.buildYear.toString();
  return '';
}

function getNumericSortYear(doc: Pick<RawProjectDoc, 'startYear' | 'completionYear' | 'buildYear'>): number {
  return doc.completionYear ?? doc.startYear ?? doc.buildYear ?? 0;
}

function formatTimeAgo(iso: string, nowMs: number): { short: string; full: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  let short: string;
  if (diffSec < 60) {
    short = `${Math.max(1, diffSec)}s ago`;
  } else if (diffSec < 3600) {
    short = `${Math.floor(diffSec / 60)}m ago`;
  } else if (diffSec < 86400) {
    short = `${Math.floor(diffSec / 3600)}h ago`;
  } else {
    short = `${Math.floor(diffSec / 86400)}d ago`;
  }

  const full = new Intl.DateTimeFormat('nb-NO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  return {
    short,
    full: `Sist endret ${full}`,
  };
}

const PlusIcon = () => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const EllipsisIcon = () => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.75" />
    <circle cx="12" cy="12" r="1.75" />
    <circle cx="19" cy="12" r="1.75" />
  </svg>
);

const SearchIcon = () => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

const GripVerticalIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="5.5" cy="3.5" r="1.2" />
    <circle cx="10.5" cy="3.5" r="1.2" />
    <circle cx="5.5" cy="8" r="1.2" />
    <circle cx="10.5" cy="8" r="1.2" />
    <circle cx="5.5" cy="12.5" r="1.2" />
    <circle cx="10.5" cy="12.5" r="1.2" />
  </svg>
);

const ImagePlaceholderIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M21 16l-5-5L5 20" />
  </svg>
);

export default function OrderableProjectList() {
  const client = useClient({ apiVersion });
  const router = useRouter();
  const { ChildLink, routerPanesState, groupIndex } = usePaneRouter();

  const [items, setItems] = useState<MergedProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Pointer-based drag-and-drop state (samme flyt som i Sidebyggeren)
  const [dragState, setDragState] = useState<{
    id: string;
    fromIndex: number;
    targetIndex: number;
    offsetY: number;
    stride: number;
  } | null>(null);

  const isDraggingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const itemsRef = useRef<MergedProjectItem[]>(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  const activeChildId = useMemo(() => {
    const nextGroup = routerPanesState[groupIndex + 1];
    const id = nextGroup?.[0]?.id;
    return id ? id.replace(/^drafts\./, '') : null;
  }, [routerPanesState, groupIndex]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const result = await client.fetch<{
        docs: RawProjectDoc[];
        orderedIds?: string[];
      }>(
        `{
          "docs": *[_type == "project"] {
            _id,
            _updatedAt,
            _createdAt,
            title,
            startYear,
            completionYear,
            buildYear,
            trashed,
            "thumbnailUrl": coalesce(coverImage.asset->url, carouselMedia[0].asset->url, carouselMedia[0].poster.asset->url)
          },
          "orderedIds": *[_id == $orderId][0].orderedIds
        }`,
        { orderId: PROJECT_ORDER_ID },
        { perspective: 'raw' }
      );

      // Slå sammen draft + published per baseId (slik Sanity's standardliste gjør)
      const grouped = new Map<string, { draft?: RawProjectDoc; published?: RawProjectDoc }>();
      for (const doc of result.docs || []) {
        const isDraft = doc._id.startsWith('drafts.');
        const baseId = isDraft ? doc._id.slice('drafts.'.length) : doc._id;
        const entry = grouped.get(baseId) ?? {};
        if (isDraft) entry.draft = doc;
        else entry.published = doc;
        grouped.set(baseId, entry);
      }

      const merged: MergedProjectItem[] = [];
      for (const [baseId, { draft, published }] of grouped.entries()) {
        const primary = draft || published;
        if (!primary) continue;
        // Skjul prosjekter i papirkurven
        if (primary.trashed === true) continue;

        const draftTime = draft ? new Date(draft._updatedAt).getTime() : 0;
        const pubTime = published ? new Date(published._updatedAt).getTime() : 0;
        const latestUpdatedAt =
          draftTime >= pubTime && draft ? draft._updatedAt : published?._updatedAt || primary._updatedAt;

        merged.push({
          baseId,
          title: primary.title || 'Uten tittel',
          year: formatYear(primary),
          sortYear: getNumericSortYear(primary),
          thumbnailUrl: primary.thumbnailUrl
            ? withSanityImageParams(primary.thumbnailUrl, { w: 120, h: 120, fit: 'crop', auto: 'format' })
            : undefined,
          hasPublished: Boolean(published),
          hasDraft: Boolean(draft),
          latestUpdatedAt,
          publishedUpdatedAt: published?._updatedAt,
          createdAt: published?._createdAt || primary._createdAt,
        });
      }

      const savedOrder = Array.isArray(result.orderedIds) ? result.orderedIds : [];
      const orderIndex = new Map<string, number>();
      savedOrder.forEach((id, idx) => orderIndex.set(id, idx));

      merged.sort((a, b) => {
        const idxA = orderIndex.get(a.baseId);
        const idxB = orderIndex.get(b.baseId);

        if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
        if (idxA !== undefined) return -1;
        if (idxB !== undefined) return 1;

        // Nye / usorterte prosjekter: nyeste oppdatering øverst første gang (før rekkefølgen låses)
        return new Date(b.latestUpdatedAt).getTime() - new Date(a.latestUpdatedAt).getTime();
      });

      setItems(merged);
      setError(null);
    } catch (err) {
      console.error('Kunne ikke hente prosjektliste:', err);
      setError('Kunne ikke hente prosjektlisten.');
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchData();
    }, 0);

    const sub = client
      .listen(
        `*[_type == "project" || _id == $orderId]`,
        { orderId: PROJECT_ORDER_ID },
        { includeResult: false, visibility: 'query' }
      )
      .subscribe({
        next: () => {
          if (isDraggingRef.current) return;
          if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
          refreshTimerRef.current = setTimeout(() => {
            void fetchData();
          }, 300);
        },
        error: (err) => {
          console.error('Feil ved sanntidsoppdatering av prosjektliste:', err);
        },
      });

    return () => {
      clearTimeout(initialTimer);
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      sub.unsubscribe();
    };
  }, [client, fetchData]);

  const persistOrder = useCallback(
    async (nextItems: MergedProjectItem[], previousItems: MergedProjectItem[]) => {
      const orderedIds = nextItems.map((i) => i.baseId);
      setSaving(true);
      setError(null);
      try {
        await client.createIfNotExists({
          _id: PROJECT_ORDER_ID,
          _type: 'projectOrder',
          orderedIds,
        });
        await client.patch(PROJECT_ORDER_ID).set({ orderedIds }).commit();
      } catch (err) {
        console.error('Kunne ikke lagre rekkefølge:', err);
        setItems(previousItems);
        setError('Kunne ikke lagre ny rekkefølge.');
      } finally {
        setSaving(false);
      }
    },
    [client]
  );

  const isSearching = searchQuery.trim().length > 0;

  const filteredItems = useMemo(() => {
    if (!isSearching) return items;
    const q = searchQuery.trim().toLowerCase();
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.year.toLowerCase().includes(q)
    );
  }, [items, isSearching, searchQuery]);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    baseId: string,
    index: number
  ) => {
    if (isSearching || e.button !== 0) return;

    const currentItems = itemsRef.current;
    if (currentItems.length < 2) return;

    const targetEl = e.target as HTMLElement | null;
    const startedOnHandle = Boolean(targetEl?.closest('[data-drag-handle]'));
    const container = scrollContainerRef.current;
    const startClientY = e.clientY;
    const startScrollTop = container ? container.scrollTop : 0;

    // Mål høyde og senterpunkt for hver rad før drag starter
    const firstEl = itemRefs.current.get(currentItems[0].baseId);
    const secondEl = currentItems[1] ? itemRefs.current.get(currentItems[1].baseId) : undefined;
    const measuredRect = itemRefs.current.get(baseId)?.getBoundingClientRect();
    let stride = measuredRect ? measuredRect.height + 4 : 68;
    if (firstEl && secondEl) {
      stride = Math.max(40, secondEl.getBoundingClientRect().top - firstEl.getBoundingClientRect().top);
    }

    let active = false;
    let lastClientY = startClientY;
    let rafId: number | null = null;
    let currentTargetIndex = index;

    const updateDragPosition = (clientY: number) => {
      const currentScrollTop = container ? container.scrollTop : 0;
      const offsetY = clientY - startClientY + (currentScrollTop - startScrollTop);
      const steps = Math.round(offsetY / stride);
      const nextTarget = Math.max(0, Math.min(currentItems.length - 1, index + steps));
      currentTargetIndex = nextTarget;

      setDragState({
        id: baseId,
        fromIndex: index,
        targetIndex: nextTarget,
        offsetY,
        stride,
      });
    };

    const startAutoScrollLoop = () => {
      if (!container) return;
      const tick = () => {
        if (!active) return;
        const rect = container.getBoundingClientRect();
        const edge = 56;
        let delta = 0;
        if (lastClientY < rect.top + edge) {
          delta = -Math.ceil(((rect.top + edge - lastClientY) / edge) * 12);
        } else if (lastClientY > rect.bottom - edge) {
          delta = Math.ceil(((lastClientY - (rect.bottom - edge)) / edge) * 12);
        }
        if (delta !== 0) {
          const prev = container.scrollTop;
          container.scrollTop += delta;
          if (container.scrollTop !== prev) {
            updateDragPosition(lastClientY);
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const activateDrag = () => {
      if (active) return;
      active = true;
      isDraggingRef.current = true;
      suppressClickRef.current = true;
      updateDragPosition(lastClientY);
      startAutoScrollLoop();
    };

    if (startedOnHandle) {
      e.preventDefault();
      activateDrag();
    }

    const onPointerMove = (moveEvent: PointerEvent) => {
      lastClientY = moveEvent.clientY;
      if (!active) {
        if (Math.abs(moveEvent.clientY - startClientY) > 5) {
          activateDrag();
        } else {
          return;
        }
      }
      moveEvent.preventDefault();
      updateDragPosition(moveEvent.clientY);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      dragCleanupRef.current = null;
    };

    const onPointerUp = async () => {
      cleanup();
      const wasActive = active;
      active = false;
      isDraggingRef.current = false;
      setDragState(null);

      if (wasActive) {
        // Hindre at nettleseren utløser klikk/navigasjon etter slipp
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);

        if (currentTargetIndex !== index) {
          const previousItems = itemsRef.current;
          const nextItems = [...previousItems];
          const [moved] = nextItems.splice(index, 1);
          nextItems.splice(currentTargetIndex, 0, moved);
          setItems(nextItems);
          await persistOrder(nextItems, previousItems);
        }
      }
    };

    dragCleanupRef.current?.();
    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const handleItemClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleSortByYear = async () => {
    const previousItems = items;
    const nextItems = [...items].sort((a, b) => {
      if (b.sortYear !== a.sortYear) return b.sortYear - a.sortYear;
      return a.title.localeCompare(b.title, 'nb');
    });
    setItems(nextItems);
    await persistOrder(nextItems, previousItems);
  };

  const handleSortByTitle = async () => {
    const previousItems = items;
    const nextItems = [...items].sort((a, b) => a.title.localeCompare(b.title, 'nb'));
    setItems(nextItems);
    await persistOrder(nextItems, previousItems);
  };

  const handleCreateProject = () => {
    router.navigateIntent('create', { type: 'project' });
  };

  return (
    <Flex
      direction="column"
      style={{
        height: '100%',
        width: '100%',
        maxWidth: activeChildId ? undefined : 350,
        borderRight: activeChildId ? undefined : '1px solid var(--card-border-color)',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <style>{`.st-work-order-item a { display: block; text-decoration: none; color: inherit; border-radius: 4px; }`}</style>
      {/* Topplinje (matcher Sanity's Work-header) */}
      <Flex
        align="center"
        justify="space-between"
        paddingX={3}
        style={{
          borderBottom: '1px solid var(--card-border-color)',
          height: 52,
          flexShrink: 0,
          gap: 8,
          boxSizing: 'border-box',
        }}
      >
        <Text size={1} weight="semibold" style={{ flexShrink: 0 }}>
          Work
        </Text>

        <Flex align="center" gap={1} style={{ flexShrink: 0 }}>
          {saving && (
            <span
              style={{
                fontSize: 11,
                color: 'var(--card-muted-fg-color)',
                marginRight: 4,
                whiteSpace: 'nowrap',
              }}
            >
              Lagrer…
            </span>
          )}

          <Button
            mode="bleed"
            padding={2}
            icon={PlusIcon}
            title="Nytt prosjekt"
            aria-label="Nytt prosjekt"
            onClick={handleCreateProject}
          />

          <MenuButton
            id="work-list-menu"
            button={
              <Button
                mode="bleed"
                padding={2}
                icon={EllipsisIcon}
                title="Flere valg"
                aria-label="Flere valg"
              />
            }
            popover={{ placement: 'bottom-end' }}
            menu={
              <Menu>
                <MenuItem
                  text="Sorter etter år (nyeste først)"
                  onClick={handleSortByYear}
                  disabled={saving || items.length < 2}
                />
                <MenuItem
                  text="Sorter etter tittel (A–Å)"
                  onClick={handleSortByTitle}
                  disabled={saving || items.length < 2}
                />
                <MenuDivider />
                <MenuItem text="Oppdater liste" onClick={fetchData} />
              </Menu>
            }
          />
        </Flex>
      </Flex>

      {/* Søkefelt */}
      <Box paddingX={3} paddingY={2} style={{ flexShrink: 0 }}>
        <TextInput
          icon={SearchIcon}
          placeholder="Search list"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.currentTarget.value)}
          fontSize={1}
          padding={2}
          border={false}
          style={{ background: 'transparent' }}
        />
        {isSearching && (
          <Box paddingTop={1} paddingLeft={1}>
            <Text size={0} muted style={{ fontSize: 11 }}>
              Tøm søkefeltet for å dra og endre rekkefølge.
            </Text>
          </Box>
        )}
        {error && (
          <Box paddingTop={2}>
            <Text size={0} style={{ color: 'var(--card-badge-critical-dot-color, #e5484d)' }}>
              {error}
            </Text>
          </Box>
        )}
      </Box>

      {/* Rullbar liste med myk dra-og-slipp (samme prinsipp som Sidebyggeren) */}
      <Box
        ref={scrollContainerRef}
        flex={1}
        overflow="auto"
        paddingX={2}
        paddingBottom={3}
        style={{ position: 'relative' }}
      >
        {loading ? (
          <Flex align="center" justify="center" padding={5}>
            <Spinner muted />
          </Flex>
        ) : filteredItems.length === 0 ? (
          <Box padding={4}>
            <Text size={1} muted align="center">
              {isSearching ? 'Ingen prosjekter matcher søket.' : 'Ingen prosjekter funnet.'}
            </Text>
          </Box>
        ) : (
          <Stack space={1}>
            {filteredItems.map((item, index) => {
              const isSelected = activeChildId === item.baseId;
              const isDragging = dragState?.id === item.baseId;
              const timeAgo = formatTimeAgo(item.latestUpdatedAt, nowMs);

              let translateY = 0;
              if (dragState) {
                if (isDragging) {
                  translateY = dragState.offsetY;
                } else if (
                  dragState.fromIndex < dragState.targetIndex &&
                  index > dragState.fromIndex &&
                  index <= dragState.targetIndex
                ) {
                  translateY = -dragState.stride;
                } else if (
                  dragState.fromIndex > dragState.targetIndex &&
                  index >= dragState.targetIndex &&
                  index < dragState.fromIndex
                ) {
                  translateY = dragState.stride;
                }
              }

              return (
                <div
                  key={item.baseId}
                  ref={(el) => {
                    if (el) itemRefs.current.set(item.baseId, el);
                    else itemRefs.current.delete(item.baseId);
                  }}
                  className="st-work-order-item"
                  onPointerDown={(e) => handlePointerDown(e, item.baseId, index)}
                  onClickCapture={handleItemClickCapture}
                  onDragStart={(e) => e.preventDefault()}
                  style={{
                    position: 'relative',
                    zIndex: isDragging ? 20 : 1,
                    transform: translateY !== 0 ? `translateY(${translateY}px)` : undefined,
                    transition: dragState
                      ? isDragging
                        ? 'none'
                        : 'transform 180ms cubic-bezier(0.2, 0, 0, 1)'
                      : undefined,
                    boxShadow: isDragging
                      ? '0 8px 24px rgba(0, 0, 0, 0.14), 0 1px 3px rgba(0, 0, 0, 0.08)'
                      : undefined,
                    borderRadius: 4,
                    touchAction: isSearching ? 'auto' : 'none',
                  }}
                >
                  <ChildLink childId={item.baseId}>
                    <Card
                      radius={2}
                      padding={2}
                      selected={isSelected}
                      tone={isSelected ? 'primary' : 'default'}
                      style={{
                        cursor: isSearching ? 'pointer' : isDragging ? 'grabbing' : 'grab',
                        userSelect: 'none',
                      }}
                    >
                      <Flex align="center" gap={2}>
                        {/* Diskret drag-håndtak */}
                        {!isSearching && (
                          <Flex
                            data-drag-handle="true"
                            align="center"
                            justify="center"
                            style={{
                              width: 14,
                              height: 28,
                              flexShrink: 0,
                              opacity: isDragging ? 0.9 : isSelected ? 0.75 : 0.35,
                              cursor: isDragging ? 'grabbing' : 'grab',
                            }}
                          >
                            <GripVerticalIcon />
                          </Flex>
                        )}

                        {/* Miniatyrbilde */}
                        <Box
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 3,
                            overflow: 'hidden',
                            flexShrink: 0,
                            backgroundColor: isSelected
                              ? 'rgba(255,255,255,0.16)'
                              : 'var(--card-border-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {item.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.thumbnailUrl}
                              alt=""
                              draggable={false}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <ImagePlaceholderIcon />
                          )}
                        </Box>

                        {/* Tittel og år */}
                        <Box flex={1} style={{ minWidth: 0 }}>
                          <Text size={1} weight="medium" textOverflow="ellipsis">
                            {item.title}
                          </Text>
                          {item.year && (
                            <Box style={{ marginTop: 9 }}>
                              <Text
                                size={1}
                                muted={!isSelected}
                                textOverflow="ellipsis"
                                style={isSelected ? { opacity: 0.85 } : undefined}
                              >
                                {item.year}
                              </Text>
                            </Box>
                          )}
                        </Box>

                        {/* Sist endret + statusprikker */}
                        <Flex align="center" gap={2} paddingRight={1} style={{ flexShrink: 0 }}>
                          {timeAgo && (
                            <span
                              title={timeAgo.full}
                              style={{
                                fontSize: 11,
                                lineHeight: 1,
                                color: 'var(--card-muted-fg-color)',
                                opacity: 0.85,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {timeAgo.short}
                            </span>
                          )}
                          <Flex align="center" gap={1} style={{ flexShrink: 0 }}>
                            {item.hasPublished ? (
                              <>
                                <span
                                  title="Publisert"
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    backgroundColor: '#21a67a',
                                    display: 'inline-block',
                                  }}
                                />
                                {item.hasDraft && (
                                  <span
                                    title="Upubliserte endringer"
                                    style={{
                                      width: 6,
                                      height: 6,
                                      borderRadius: '50%',
                                      backgroundColor: '#e08e00',
                                      display: 'inline-block',
                                    }}
                                  />
                                )}
                              </>
                            ) : (
                              <span
                                title="Utkast (ikke publisert ennå)"
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: '50%',
                                  backgroundColor: '#2276fc',
                                  display: 'inline-block',
                                }}
                              />
                            )}
                          </Flex>
                        </Flex>
                      </Flex>
                    </Card>
                  </ChildLink>
                </div>
              );
            })}
          </Stack>
        )}
      </Box>
    </Flex>
  );
}
