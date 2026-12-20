'use client';

import React from 'react';
import { FieldProps, ObjectInputProps, useFormValue } from 'sanity';
import { Card, Stack, Text } from '@sanity/ui';

export function SeoGuideCard() {
  return (
    <Card padding={3} radius={2} tone="transparent" border>
      <Stack space={3}>
        <Text size={1} weight="semibold">
          Slik fungerer SEO på nettsiden
        </Text>
        <Text size={1} muted>
          Alle feltene under er valgfrie. Hvis de står tomme, genererer nettsiden automatisk
          sidetittel, beskrivelse og delingsbilde fra innholdet på siden.
        </Text>
        <Stack space={2}>
          <Text size={1} muted>
            • <strong>Automatisk i bakgrunnen:</strong> Hver side får egne metatagger på norsk og
            engelsk, <code>hreflang</code>-kobling mellom språkene, oppdatert{' '}
            <code>sitemap.xml</code> og strukturerte data (Schema.org) for kontor, prosjekter,
            steder, bilder og nyheter.
          </Text>
          <Text size={1} muted>
            • <strong>Hvorfor det fungerer:</strong> Søkemotorer vurderer sider ut fra tydelig
            struktur, konkrete stedsnavn, prosjekttyper og faktisk innhold. Fordi tittel, brødtekst,
            metadata og alt-tekster henger sammen og oppdateres direkte fra Sanity, får Google
            konsistente og ferske signaler uten ekstra vedlikehold.
          </Text>
          <Text size={1} muted>
            • <strong>Når du bør bruke feltene under:</strong> Kun når du vil styre eksakt ordlyd i
            søkeresultatet, velge et eget delingsbilde (1200×630), eller skjule en side fra
            søkemotorer (<code>noindex</code>).
          </Text>
        </Stack>
      </Stack>
    </Card>
  );
}

/**
 * Viser SEO-forklaringen øverst på SEO-fanen for dokumenter som starter med seo-objektet
 * (Prosjekter og Studio). På Site Settings vises den i stedet over defaultOgImage øverst i fanen.
 */
export function SeoObjectInput(props: ObjectInputProps) {
  const docType = useFormValue(['_type']) as string | undefined;
  const showBanner = docType !== 'siteSettings';

  return (
    <Stack space={4}>
      {showBanner && <SeoGuideCard />}
      {props.renderDefault(props)}
    </Stack>
  );
}

/**
 * Viser SEO-forklaringen helt øverst i «SEO & Deling»-fanen i Site Settings.
 */
export function SiteSettingsSeoTopField(props: FieldProps) {
  return (
    <Stack space={4}>
      <SeoGuideCard />
      {props.renderDefault(props)}
    </Stack>
  );
}
