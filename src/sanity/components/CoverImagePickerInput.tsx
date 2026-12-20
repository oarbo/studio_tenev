'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { InputProps, set, unset, useClient, useFormValue } from 'sanity';
import { Badge, Box, Button, Card, Flex, Grid, Spinner, Stack, Text } from '@sanity/ui';
import { apiVersion } from '../env';
import { applyCropToSanityImage, SanityCrop, SanityImageDimensions, withSanityImageParams } from '@/utils/sanityImage';

interface RawSanityImage {
  _type?: string;
  asset?: { _ref?: string; _id?: string };
  alt?: string;
  caption?: string;
  crop?: SanityCrop;
  hotspot?: {
    _type?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
}

interface ExtractedImageCandidate {
  assetId: string;
  alt?: string;
  crop?: SanityCrop;
  hotspot?: RawSanityImage['hotspot'];
  source: string;
  order: number;
}

interface ResolvedImageCandidate extends ExtractedImageCandidate {
  thumbUrl: string;
  aspectRatio: number;
  orientation: 'portrait' | 'landscape' | 'square';
}

function getOrientation(aspectRatio: number): 'portrait' | 'landscape' | 'square' {
  if (aspectRatio < 0.96) return 'portrait';
  if (aspectRatio > 1.04) return 'landscape';
  return 'square';
}

function orientationLabel(orientation: 'portrait' | 'landscape' | 'square'): string {
  if (orientation === 'portrait') return 'Portrett';
  if (orientation === 'landscape') return 'Landskap';
  return 'Kvadrat';
}

function extractProjectImageCandidates(
  carouselMedia: unknown,
  contentBlocks: unknown
): ExtractedImageCandidate[] {
  const seen = new Set<string>();
  const list: ExtractedImageCandidate[] = [];

  const pushImage = (img: RawSanityImage | undefined | null, source: string) => {
    if (!img || typeof img !== 'object') return;
    const assetId = img.asset?._ref || img.asset?._id;
    if (!assetId || typeof assetId !== 'string' || !assetId.startsWith('image-')) return;
    if (seen.has(assetId)) return;
    seen.add(assetId);
    list.push({
      assetId,
      alt: typeof img.alt === 'string' && img.alt.trim() ? img.alt.trim() : undefined,
      crop: img.crop,
      hotspot: img.hotspot,
      source,
      order: list.length,
    });
  };

  if (Array.isArray(carouselMedia)) {
    for (const item of carouselMedia) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as RawSanityImage & { poster?: RawSanityImage };
      if (rec._type === 'carouselVideo') {
        pushImage(rec.poster, 'Toppkarusell');
      } else {
        pushImage(rec, 'Toppkarusell');
      }
    }
  }

  if (Array.isArray(contentBlocks)) {
    for (const block of contentBlocks) {
      if (!block || typeof block !== 'object') continue;
      const b = block as {
        _type?: string;
        disabled?: boolean;
        image?: RawSanityImage;
        items?: Array<RawSanityImage & { poster?: RawSanityImage }>;
        images?: RawSanityImage[];
        columns?: Array<{ _type?: string; image?: RawSanityImage }>;
      };
      if (b.disabled === true) continue;

      if (b._type === 'imageBlock') {
        pushImage(b.image, 'Sidebygger');
      } else if (b._type === 'carouselBlock' && Array.isArray(b.items)) {
        for (const item of b.items) {
          if (item?._type === 'carouselVideo') {
            pushImage(item.poster, 'Sidebygger');
          } else {
            pushImage(item, 'Sidebygger');
          }
        }
      } else if (b._type === 'slideshowBlock' && Array.isArray(b.images)) {
        for (const img of b.images) {
          pushImage(img, 'Sidebygger');
        }
      } else if (b._type === 'columnsBlock' && Array.isArray(b.columns)) {
        for (const col of b.columns) {
          if (col?._type === 'columnImage') {
            pushImage(col.image, 'Sidebygger');
          }
        }
      }
    }
  }

  return list;
}

/**
 * Visningsbilde-velger for Desktop (landskap) og Mobil (portrett).
 * - Viser hvilket bilde som velges automatisk når feltet står tomt.
 * - Lar brukeren velge direkte fra prosjektets eksisterende bilder (sortert etter foretrukket format),
 *   eller laste opp / beskjære et eget bilde via standard Sanity-bildekomponenten.
 */
export default function CoverImagePickerInput(props: InputProps) {
  const { value, onChange, readOnly, path, renderDefault } = props;
  const client = useClient({ apiVersion });

  const fieldName = String(path[path.length - 1] || '');
  const isMobileField = fieldName === 'mobileCoverImage';

  const carouselMedia = useFormValue(['carouselMedia']);
  const contentBlocks = useFormValue(['contentBlocks']);

  const currentVal = (value && typeof value === 'object' ? value : null) as RawSanityImage | null;
  const currentAssetId = currentVal?.asset?._ref || currentVal?.asset?._id || null;

  const candidates = useMemo(
    () => extractProjectImageCandidates(carouselMedia, contentBlocks),
    [carouselMedia, contentBlocks]
  );

  const assetIdsKey = useMemo(
    () => candidates.map((c) => c.assetId).join('|'),
    [candidates]
  );

  const [assetMetaMap, setAssetMetaMap] = useState<
    Record<string, { url: string; dimensions?: SanityImageDimensions }>
  >({});
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const ids = assetIdsKey ? assetIdsKey.split('|') : [];
    if (ids.length === 0) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });

    client
      .fetch<Array<{ _id: string; url: string; dimensions?: SanityImageDimensions }>>(
        `*[_id in $ids]{ _id, url, "dimensions": metadata.dimensions }`,
        { ids }
      )
      .then((rows) => {
        if (cancelled || !Array.isArray(rows)) return;
        const next: Record<string, { url: string; dimensions?: SanityImageDimensions }> = {};
        for (const row of rows) {
          if (row?._id && row?.url) {
            next[row._id] = { url: row.url, dimensions: row.dimensions };
          }
        }
        setAssetMetaMap(next);
      })
      .catch((err) => {
        console.error('Kunne ikke hente prosjektbilder til velgeren:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assetIdsKey, client]);

  const resolvedImages = useMemo<ResolvedImageCandidate[]>(() => {
    const out: ResolvedImageCandidate[] = [];
    for (const c of candidates) {
      const meta = assetMetaMap[c.assetId];
      if (!meta?.url) continue;
      const cropped = applyCropToSanityImage(meta.url, meta.dimensions, c.crop);
      const ar = cropped.aspectRatio || meta.dimensions?.aspectRatio || 1.4;
      const thumbUrl = withSanityImageParams(cropped.url || meta.url, {
        w: 280,
        auto: 'format',
        q: 75,
      });
      out.push({
        ...c,
        thumbUrl,
        aspectRatio: ar,
        orientation: getOrientation(ar),
      });
    }
    return out;
  }, [assetMetaMap, candidates]);

  const autoDefault = useMemo(() => {
    if (resolvedImages.length === 0) return null;
    if (isMobileField) {
      return (
        resolvedImages.find((img) => img.aspectRatio < 1) ||
        resolvedImages[0]
      );
    }
    return resolvedImages[0];
  }, [isMobileField, resolvedImages]);

  const hasPortraitImage = useMemo(
    () => resolvedImages.some((img) => img.aspectRatio < 1),
    [resolvedImages]
  );

  // Sorter valgboksen så foretrukket orientering alltid ligger øverst
  const sortedForPicker = useMemo(() => {
    const copy = [...resolvedImages];
    copy.sort((a, b) => {
      const aPreferred = isMobileField ? a.aspectRatio < 1 : a.aspectRatio >= 1;
      const bPreferred = isMobileField ? b.aspectRatio < 1 : b.aspectRatio >= 1;
      if (aPreferred !== bPreferred) return aPreferred ? -1 : 1;
      return a.order - b.order;
    });
    return copy;
  }, [isMobileField, resolvedImages]);

  const handleSelectCandidate = useCallback(
    (img: ResolvedImageCandidate) => {
      if (readOnly) return;
      const nextVal: Record<string, unknown> = {
        _type: 'image',
        asset: { _type: 'reference', _ref: img.assetId },
      };
      if (img.crop) nextVal.crop = img.crop;
      if (img.hotspot) nextVal.hotspot = img.hotspot;
      if (img.alt) nextVal.alt = img.alt;

      onChange(set(nextVal));
      setPickerOpen(false);
    },
    [onChange, readOnly]
  );

  const handleResetToAuto = useCallback(() => {
    if (readOnly) return;
    onChange(unset());
  }, [onChange, readOnly]);

  return (
    <Stack space={3}>
      {renderDefault(props)}

      {!currentAssetId && autoDefault && (
        <Card padding={2} radius={2} border tone="transparent">
          <Flex align="center" gap={3}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={autoDefault.thumbUrl}
              alt={autoDefault.alt || 'Automatisk visningsbilde'}
              style={{
                width: '44px',
                height: '44px',
                objectFit: 'cover',
                borderRadius: '3px',
                flexShrink: 0,
              }}
            />
            <Stack space={2} flex={1}>
              <Flex align="center" gap={2} wrap="wrap">
                <Text size={1} weight="medium">
                  Automatisk standard
                </Text>
                <Badge fontSize={0} tone={
                  isMobileField
                    ? autoDefault.aspectRatio < 1
                      ? 'positive'
                      : 'caution'
                    : 'default'
                }>
                  {orientationLabel(autoDefault.orientation)}
                </Badge>
              </Flex>
              <Text size={0} muted>
                {isMobileField
                  ? hasPortraitImage
                    ? 'Henter første portrettbilde i prosjektet automatisk.'
                    : 'Ingen portrettbilder funnet — bruker desktop-bildet som fallback.'
                  : 'Henter første bilde i Toppkarusellen automatisk.'}
              </Text>
            </Stack>
          </Flex>
        </Card>
      )}

      {!readOnly && (
        <Flex align="center" gap={2} wrap="wrap">
          {candidates.length > 0 && (
            <Button
              type="button"
              mode={pickerOpen ? 'default' : 'ghost'}
              fontSize={1}
              padding={2}
              text={
                pickerOpen
                  ? 'Skjul bildevalg'
                  : `Velg fra prosjektets bilder (${candidates.length})`
              }
              onClick={() => setPickerOpen((prev) => !prev)}
            />
          )}
          {currentAssetId && (
            <Button
              type="button"
              mode="bleed"
              tone="default"
              fontSize={1}
              padding={2}
              text="Bruk automatisk"
              onClick={handleResetToAuto}
            />
          )}
        </Flex>
      )}

      {pickerOpen && !readOnly && (
        <Card padding={3} radius={2} border tone="default">
          <Stack space={3}>
            <Text size={1} muted>
              {isMobileField
                ? 'Velg visningsbilde for mobil (portrettbilder vises først):'
                : 'Velg visningsbilde for desktop (landskapsbilder vises først):'}
            </Text>

            {loading && resolvedImages.length === 0 ? (
              <Flex justify="center" padding={4}>
                <Spinner size={2} />
              </Flex>
            ) : (
              <Grid columns={[2, 3]} gap={2}>
                {sortedForPicker.map((img) => {
                  const isSelected = currentAssetId === img.assetId;
                  return (
                    <button
                      key={img.assetId}
                      type="button"
                      onClick={() => handleSelectCandidate(img)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        padding: '6px',
                        borderRadius: '4px',
                        border: isSelected
                          ? '2px solid #2276fc'
                          : '1px solid var(--card-border-color, #e2e8f0)',
                        background: isSelected
                          ? 'rgba(34, 118, 252, 0.06)'
                          : 'var(--card-bg-color, #fff)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <Box
                        style={{
                          width: '100%',
                          aspectRatio: '4 / 3',
                          overflow: 'hidden',
                          borderRadius: '2px',
                          background: '#f1f5f9',
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.thumbUrl}
                          alt={img.alt || img.source}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      </Box>
                      <Flex align="center" justify="space-between" gap={1}>
                        <Text size={0} muted>
                          {orientationLabel(img.orientation)}
                        </Text>
                        {isSelected && (
                          <Text size={0} weight="semibold" style={{ color: '#2276fc' }}>
                            Valgt
                          </Text>
                        )}
                      </Flex>
                    </button>
                  );
                })}
              </Grid>
            )}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
