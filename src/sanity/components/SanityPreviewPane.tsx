'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Card, Flex, Text } from '@sanity/ui';
import type { UserViewComponent } from 'sanity/structure';

type ViewportMode = 'desktop' | 'ipad' | 'mobile';
type PreviewLocale = 'no' | 'en';

const VIEWPORT_PRESETS: Record<ViewportMode, { width: number; height: number; label: string }> = {
  desktop: { width: 1440, height: 900, label: 'Desktop' },
  ipad: { width: 820, height: 1180, label: 'iPad' },
  mobile: { width: 390, height: 844, label: 'Mobil' },
};

function resolvePreviewPath(
  doc: Record<string, unknown> | null | undefined,
  locale: PreviewLocale
): string | null {
  if (!doc) return null;
  const type = doc._type as string | undefined;
  const prefix = locale === 'en' ? '/en' : '';

  if (type === 'landingPage') {
    return prefix || '/';
  }
  if (type === 'studio') {
    return `${prefix}/studio`;
  }
  if (type === 'news') {
    const baseId = typeof doc._id === 'string' ? doc._id.replace(/^drafts\./, '') : '';
    return baseId ? `${prefix}/news#news-${baseId}` : `${prefix}/news`;
  }
  if (type === 'project') {
    const slugObj = doc.slug as { current?: string } | undefined;
    const slug = slugObj?.current;
    if (!slug) return null;
    return `${prefix}/work/${slug}`;
  }
  return null;
}

/**
 * Forhåndsvisningsfane i Sanity Studio (Draft Mode):
 * - Desktop: tvungen 1440×900-viewport skalert ned for å passe i sidepanelet,
 *   slik at den ekte desktop-layouten alltid vises (aldri iPad-versjon i smalt vindu).
 * - iPad: 820×1180 skalert til å passe.
 * - Mobil: 390×844.
 */
const SanityPreviewPane: UserViewComponent = (props) => {
  const { document: sanityDoc } = props;
  const displayed = (sanityDoc.displayed || sanityDoc.draft || sanityDoc.published) as
    | Record<string, unknown>
    | undefined;

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [locale, setLocale] = useState<PreviewLocale>('no');
  const [reloadTick, setReloadTick] = useState(0);
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      setContainerSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const previewPath = useMemo(() => resolvePreviewPath(displayed, locale), [displayed, locale]);

  const draftEnableUrl = useMemo(() => {
    if (!previewPath) return null;
    const params = new URLSearchParams({ redirect: previewPath });
    return `/api/draft-mode/enable?${params.toString()}`;
  }, [previewPath]);

  const iframeSrc = useMemo(() => {
    if (!draftEnableUrl) return null;
    return `${draftEnableUrl}&_r=${reloadTick}`;
  }, [draftEnableUrl, reloadTick]);

  const preset = VIEWPORT_PRESETS[viewport];

  // Skaler Desktop/iPad ned proporsjonalt slik at iframen alltid holder sin ekte bredde
  const scale = useMemo(() => {
    if (containerSize.width <= 0 || containerSize.height <= 0) return 1;
    const padX = viewport === 'desktop' ? 24 : 32;
    const padY = 32;
    const availW = Math.max(200, containerSize.width - padX);
    const availH = Math.max(200, containerSize.height - padY);
    if (viewport === 'desktop') {
      return Math.min(1, availW / preset.width, availH / preset.height);
    }
    if (viewport === 'ipad') {
      return Math.min(1, availW / preset.width);
    }
    return 1;
  }, [containerSize, preset.height, preset.width, viewport]);

  const scaledW = Math.round(preset.width * scale);
  const scaledH = Math.round(preset.height * scale);

  if (!previewPath || !draftEnableUrl || !iframeSrc) {
    return (
      <Flex align="center" justify="center" padding={5} style={{ height: '100%' }}>
        <Card padding={4} radius={2} border>
          <Text size={1} muted align="center">
            Legg inn en <strong>Slug (URL)</strong> på prosjektet for å aktivere forhåndsvisning.
          </Text>
        </Card>
      </Flex>
    );
  }

  return (
    <Flex direction="column" style={{ height: '100%', overflow: 'hidden' }}>
      {/* Verktøylinje */}
      <Flex
        align="center"
        justify="space-between"
        paddingX={3}
        paddingY={2}
        gap={2}
        wrap="wrap"
        style={{
          borderBottom: '1px solid var(--card-border-color)',
          flexShrink: 0,
          backgroundColor: 'var(--card-bg-color)',
        }}
      >
        <Flex align="center" gap={1}>
          {(['desktop', 'ipad', 'mobile'] as ViewportMode[]).map((mode) => (
            <Button
              key={mode}
              type="button"
              mode={viewport === mode ? 'default' : 'ghost'}
              tone={viewport === mode ? 'primary' : 'default'}
              fontSize={1}
              padding={2}
              text={VIEWPORT_PRESETS[mode].label}
              onClick={() => setViewport(mode)}
            />
          ))}
          <span
            aria-hidden="true"
            style={{
              width: 1,
              height: 18,
              backgroundColor: 'var(--card-border-color)',
              margin: '0 4px',
            }}
          />
          <Button
            type="button"
            mode={locale === 'no' ? 'default' : 'ghost'}
            fontSize={1}
            padding={2}
            text="NO"
            onClick={() => setLocale('no')}
          />
          <Button
            type="button"
            mode={locale === 'en' ? 'default' : 'ghost'}
            fontSize={1}
            padding={2}
            text="EN"
            onClick={() => setLocale('en')}
          />
        </Flex>

        <Flex align="center" gap={2}>
          <span
            style={{
              fontSize: 11,
              color: 'var(--card-muted-fg-color)',
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {preset.width}×{preset.height}
            {scale < 0.99 ? ` (${Math.round(scale * 100)}%)` : ''}
          </span>
          <Button
            type="button"
            mode="ghost"
            fontSize={1}
            padding={2}
            text="Oppdater"
            onClick={() => setReloadTick((n) => n + 1)}
          />
          <Button
            as="a"
            href={draftEnableUrl}
            target="_blank"
            rel="noopener noreferrer"
            mode="ghost"
            fontSize={1}
            padding={2}
            text="Åpne ↗"
          />
        </Flex>
      </Flex>

      {/* Forhåndsvisningsramme */}
      <Box
        ref={stageRef}
        flex={1}
        style={{
          backgroundColor: '#f1f5f9',
          overflow: 'auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: viewport === 'desktop' ? 'center' : 'flex-start',
          padding: '16px 12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: scaledW,
            height: scaledH,
            flexShrink: 0,
            position: 'relative',
            borderRadius: 8,
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
          }}
        >
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={`Forhåndsvisning (${preset.label})`}
            style={{
              width: preset.width,
              height: preset.height,
              border: 'none',
              display: 'block',
              transform: scale < 1 ? `scale(${scale})` : undefined,
              transformOrigin: 'top left',
              backgroundColor: '#ffffff',
            }}
          />
        </div>
      </Box>
    </Flex>
  );
};

export default SanityPreviewPane;
