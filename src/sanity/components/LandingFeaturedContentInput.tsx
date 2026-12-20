'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrayOfObjectsInputProps, set, useClient } from 'sanity';
import { Card, Stack, Text } from '@sanity/ui';
import { apiVersion } from '../env';

/**
 * Når Landing Page åpnes første gang (tom liste), henter denne automatisk
 * eksisterende Forside-innhold fra Site Settings slik at ingenting må legges inn på nytt.
 */
export default function LandingFeaturedContentInput(props: ArrayOfObjectsInputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  const client = useClient({ apiVersion });
  const hasCheckedRef = useRef(false);
  const [importedNotice, setImportedNotice] = useState(false);

  useEffect(() => {
    if (hasCheckedRef.current || readOnly) return;
    if (Array.isArray(value) && value.length > 0) {
      hasCheckedRef.current = true;
      return;
    }

    hasCheckedRef.current = true;
    let cancelled = false;

    client
      .fetch<unknown[] | null>(`*[_type == "siteSettings"][0].featuredContent`)
      .then((legacyItems) => {
        if (cancelled) return;
        if (Array.isArray(legacyItems) && legacyItems.length > 0) {
          onChange(set(legacyItems));
          setImportedNotice(true);
        }
      })
      .catch((err) => {
        console.error('Kunne ikke hente eksisterende forside-innhold:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [client, onChange, readOnly, value]);

  return (
    <Stack space={3}>
      {importedNotice && (
        <Card padding={3} radius={2} tone="primary" border>
          <Text size={1}>
            Eksisterende forside-innhold ble automatisk hentet fra Site Settings. Klikk{' '}
            <strong>Publish</strong> for å lagre det her på Landing Page.
          </Text>
        </Card>
      )}
      {renderDefault(props)}
    </Stack>
  );
}
