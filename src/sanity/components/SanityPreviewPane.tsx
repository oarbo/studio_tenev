'use client';

import React, { useMemo, useState } from 'react';
import { Box, Button, Card, Flex, Text } from '@sanity/ui';
import type { UserViewComponent } from 'sanity/structure';

type ViewportMode = 'desktop' | 'mobile';
type PreviewLocale = 'no' | 'en';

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
 * Viser upubliserte utkast side ved side med redigeringsskjemaet,
 * med brytere for Desktop/Mobil og NO/EN.
 */
const SanityPreviewPane: UserViewComponent = (props) => {
  const { document: sanityDoc } = props;
  const displayed = (sanityDoc.displayed || sanityDoc.draft || sanityDoc.published) as
    | Record<string, unknown>
    | undefined;

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [locale, setLocale] = useState<PreviewLocale>('no');
  const [reloadTick, setReloadTick] = useState(0);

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
        style={{
          borderBottom: '1px solid var(--card-border-color)',
          flexShrink: 0,
          backgroundColor: 'var(--card-bg-color)',
        }}
      >
        <Flex align="center" gap={1}>
          <Button
            type="button"
            mode={viewport === 'desktop' ? 'default' : 'ghost'}
            tone={viewport === 'desktop' ? 'primary' : 'default'}
            fontSize={1}
            padding={2}
            text="Desktop"
            onClick={() => setViewport('desktop')}
          />
          <Button
            type="button"
            mode={viewport === 'mobile' ? 'default' : 'ghost'}
            tone={viewport === 'mobile' ? 'primary' : 'default'}
            fontSize={1}
            padding={2}
            text="Mobil"
            onClick={() => setViewport('mobile')}
          />
          <span
            aria-hidden="true"
            style={{ width: 1, height: 18, backgroundColor: 'var(--card-border-color)', margin: '0 4px' }}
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
        flex={1}
        style={{
          backgroundColor: viewport === 'mobile' ? '#f1f5f9' : '#ffffff',
          overflow: 'auto',
          display: 'flex',
          justifyContent: 'center',
          alignItems: viewport === 'mobile' ? 'flex-start' : 'stretch',
          padding: viewport === 'mobile' ? '24px 12px' : 0,
        }}
      >
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title="Forhåndsvisning av utkast"
          style={{
            width: viewport === 'mobile' ? 390 : '100%',
            height: viewport === 'mobile' ? 844 : '100%',
            maxWidth: '100%',
            border: viewport === 'mobile' ? '1px solid #cbd5e1' : 'none',
            borderRadius: viewport === 'mobile' ? 10 : 0,
            backgroundColor: '#ffffff',
            boxShadow: viewport === 'mobile' ? '0 10px 30px rgba(0,0,0,0.08)' : 'none',
            display: 'block',
            flexShrink: 0,
          }}
        />
      </Box>
    </Flex>
  );
};

export default SanityPreviewPane;
