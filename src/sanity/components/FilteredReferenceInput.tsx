'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReferenceInputProps, set, unset, useClient } from 'sanity';
import { Box, Button, Card, Flex, Spinner, Stack, Text, TextInput } from '@sanity/ui';
import { withSanityImageParams } from '@/utils/sanityImage';
import { apiVersion } from '../env';

type FilterKind = 'all' | 'project' | 'news';

interface CandidateDoc {
  _id: string;
  _type: 'project' | 'news';
  title: string;
  yearLabel?: string;
  thumbnailUrl?: string;
}

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ImagePlaceholderIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M21 16l-5-5L5 20" />
  </svg>
);

function formatCandidateYear(raw: {
  _type: 'project' | 'news';
  startYear?: number;
  completionYear?: number;
  buildYear?: number;
  date?: string;
}): string {
  if (raw._type === 'news' && raw.date) {
    const d = new Date(raw.date);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('nb-NO', { year: 'numeric' });
    }
    return '';
  }
  if (raw.completionYear) return String(raw.completionYear);
  if (raw.startYear) return String(raw.startYear);
  if (raw.buildYear) return String(raw.buildYear);
  return '';
}

/**
 * Kompakt, konvensjonell referansevelger (nedtrekk) med filtrering mellom
 * Alle · Prosjekter · Nyheter + søk og miniatyrbilder.
 */
export default function FilteredReferenceInput(props: ReferenceInputProps) {
  const { value, onChange, readOnly } = props;
  const client = useClient({ apiVersion });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedRefId = value?._ref ? value._ref.replace(/^drafts\./, '') : null;

  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<FilterKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<CandidateDoc[]>([]);

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await client.fetch<
        Array<{
          _id: string;
          _type: 'project' | 'news';
          title?: string;
          startYear?: number;
          completionYear?: number;
          buildYear?: number;
          date?: string;
          thumbnailUrl?: string;
        }>
      >(
        `*[_type in ["project", "news"] && trashed != true] | order(_updatedAt desc) {
          _id,
          _type,
          title,
          startYear,
          completionYear,
          buildYear,
          date,
          "thumbnailUrl": select(
            _type == "project" => coalesce(coverImage.asset->url, carouselMedia[0].asset->url, carouselMedia[0].poster.asset->url),
            image.asset->url
          )
        }`,
        {},
        { perspective: 'raw' }
      );

      // Slå sammen draft + published per baseId (prioriter draft for ferskeste tittel/bilde)
      const map = new Map<string, CandidateDoc>();
      for (const doc of raw || []) {
        const isDraft = doc._id.startsWith('drafts.');
        const baseId = isDraft ? doc._id.slice('drafts.'.length) : doc._id;
        if (map.has(baseId) && !isDraft) continue;
        map.set(baseId, {
          _id: baseId,
          _type: doc._type,
          title: doc.title || 'Uten tittel',
          yearLabel: formatCandidateYear(doc),
          thumbnailUrl: doc.thumbnailUrl
            ? withSanityImageParams(doc.thumbnailUrl, { w: 96, h: 96, fit: 'crop', auto: 'format' })
            : undefined,
        });
      }

      const list = Array.from(map.values()).sort((a, b) =>
        a.title.localeCompare(b.title, 'nb')
      );
      setCandidates(list);
    } catch (err) {
      console.error('Kunne ikke hente prosjekter og nyheter:', err);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchCandidates();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchCandidates]);

  // Lukk nedtrekkslisten ved klikk utenfor eller Escape
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const selectedDoc = useMemo(
    () => (selectedRefId ? candidates.find((c) => c._id === selectedRefId) : undefined),
    [candidates, selectedRefId]
  );

  const projectCount = useMemo(
    () => candidates.filter((c) => c._type === 'project').length,
    [candidates]
  );
  const newsCount = useMemo(
    () => candidates.filter((c) => c._type === 'news').length,
    [candidates]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((doc) => {
      if (filter !== 'all' && doc._type !== filter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        (doc.yearLabel || '').toLowerCase().includes(q)
      );
    });
  }, [candidates, filter, searchQuery]);

  const handleSelect = (doc: CandidateDoc) => {
    if (readOnly) return;
    onChange(set({ _type: 'reference', _ref: doc._id }));
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (readOnly) return;
    onChange(unset());
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Kompakt utløserlinje (nedtrekk) */}
      <div
        role="button"
        tabIndex={readOnly ? -1 : 0}
        onClick={() => !readOnly && setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (readOnly) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: selectedRefId ? '6px 10px' : '9px 12px',
          borderRadius: 3,
          border: isOpen
            ? '1px solid var(--card-focus-ring-color, #2563eb)'
            : '1px solid var(--card-border-color, #d4d8df)',
          backgroundColor: 'var(--card-bg-color, #ffffff)',
          cursor: readOnly ? 'default' : 'pointer',
          boxSizing: 'border-box',
          minHeight: 40,
        }}
      >
        {selectedRefId ? (
          <>
            <Box
              style={{
                width: 34,
                height: 34,
                borderRadius: 3,
                overflow: 'hidden',
                flexShrink: 0,
                backgroundColor: 'var(--card-border-color, #e5e7eb)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {selectedDoc?.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedDoc.thumbnailUrl}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <ImagePlaceholderIcon />
              )}
            </Box>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  lineHeight: 1.3,
                  color: 'var(--card-fg-color, #111827)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {selectedDoc?.title || 'Valgt dokument'}
              </span>
              <span
                style={{
                  fontSize: 12,
                  lineHeight: 1.3,
                  color: 'var(--card-muted-fg-color, #6b7280)',
                }}
              >
                {selectedDoc?._type === 'news' ? 'Nyhet' : 'Prosjekt'}
                {selectedDoc?.yearLabel ? ` · ${selectedDoc.yearLabel}` : ''}
              </span>
            </div>

            {!readOnly && (
              <Flex align="center" gap={1} style={{ flexShrink: 0 }}>
                <Button
                  type="button"
                  mode="bleed"
                  padding={2}
                  fontSize={1}
                  tone="critical"
                  text="Fjern"
                  onClick={handleClear}
                />
                <Flex
                  align="center"
                  justify="center"
                  style={{
                    padding: '0 4px',
                    color: 'var(--card-muted-fg-color, #6b7280)',
                    transform: isOpen ? 'rotate(180deg)' : undefined,
                    transition: 'transform 150ms ease',
                  }}
                >
                  <ChevronDownIcon />
                </Flex>
              </Flex>
            )}
          </>
        ) : (
          <>
            <span
              style={{
                flex: 1,
                fontSize: 14,
                lineHeight: 1.3,
                color: 'var(--card-muted-fg-color, #6b7280)',
              }}
            >
              Velg prosjekt eller nyhet…
            </span>
            <Flex
              align="center"
              justify="center"
              style={{
                color: 'var(--card-muted-fg-color, #6b7280)',
                transform: isOpen ? 'rotate(180deg)' : undefined,
                transition: 'transform 150ms ease',
              }}
            >
              <ChevronDownIcon />
            </Flex>
          </>
        )}
      </div>

      {/* Nedtrekksliste med filtrering (Alle · Prosjekter · Nyheter) og søk */}
      {isOpen && !readOnly && (
        <Card
          padding={2}
          radius={2}
          border
          shadow={2}
          style={{
            marginTop: 6,
            backgroundColor: 'var(--card-bg-color, #ffffff)',
          }}
        >
          <Stack space={2}>
            <Flex align="center" gap={1} wrap="wrap">
              <Button
                type="button"
                padding={2}
                fontSize={1}
                mode={filter === 'all' ? 'default' : 'ghost'}
                tone={filter === 'all' ? 'primary' : 'default'}
                text={`Alle (${candidates.length})`}
                onClick={() => setFilter('all')}
              />
              <Button
                type="button"
                padding={2}
                fontSize={1}
                mode={filter === 'project' ? 'default' : 'ghost'}
                tone={filter === 'project' ? 'primary' : 'default'}
                text={`Prosjekter (${projectCount})`}
                onClick={() => setFilter('project')}
              />
              <Button
                type="button"
                padding={2}
                fontSize={1}
                mode={filter === 'news' ? 'default' : 'ghost'}
                tone={filter === 'news' ? 'primary' : 'default'}
                text={`Nyheter (${newsCount})`}
                onClick={() => setFilter('news')}
              />
            </Flex>

            <TextInput
              icon={SearchIcon}
              placeholder="Søk etter tittel eller år…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              fontSize={1}
              autoFocus
            />

            <Box style={{ maxHeight: 260, overflowY: 'auto' }}>
              {loading ? (
                <Flex justify="center" align="center" padding={4}>
                  <Spinner muted />
                </Flex>
              ) : filtered.length === 0 ? (
                <Box padding={3}>
                  <Text size={1} muted align="center">
                    Ingen treff.
                  </Text>
                </Box>
              ) : (
                <Stack space={1}>
                  {filtered.map((doc) => {
                    const isSelected = selectedRefId === doc._id;
                    return (
                      <Card
                        key={doc._id}
                        padding={2}
                        radius={2}
                        selected={isSelected}
                        tone={isSelected ? 'primary' : 'default'}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleSelect(doc)}
                      >
                        <Flex align="center" gap={3}>
                          <Box
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 3,
                              overflow: 'hidden',
                              flexShrink: 0,
                              backgroundColor: 'var(--card-border-color, #e5e7eb)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {doc.thumbnailUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={doc.thumbnailUrl}
                                alt=""
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                            ) : (
                              <ImagePlaceholderIcon />
                            )}
                          </Box>

                          <div
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 3,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 14,
                                fontWeight: 500,
                                lineHeight: 1.3,
                                color: 'var(--card-fg-color, #111827)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {doc.title}
                            </span>
                            <span
                              style={{
                                fontSize: 12,
                                lineHeight: 1.3,
                                color: 'var(--card-muted-fg-color, #6b7280)',
                              }}
                            >
                              {doc._type === 'news' ? 'Nyhet' : 'Prosjekt'}
                              {doc.yearLabel ? ` · ${doc.yearLabel}` : ''}
                            </span>
                          </div>
                        </Flex>
                      </Card>
                    );
                  })}
                </Stack>
              )}
            </Box>
          </Stack>
        </Card>
      )}
    </div>
  );
}
