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
    if (readOnly) return;

    // Normaliser gamle enkle reference-elementer til unified customFeaturedItem-objekter
    if (Array.isArray(value) && value.length > 0) {
      const needsMigration = value.some(
        (entry) =>
          entry &&
          typeof entry === 'object' &&
          (entry as { _type?: string; _ref?: string })._type === 'reference' &&
          typeof (entry as { _ref?: string })._ref === 'string'
      );
      if (needsMigration) {
        const normalized = value.map((entry) => {
          const obj = entry as { _type?: string; _ref?: string; _key?: string };
          if (obj && obj._type === 'reference' && typeof obj._ref === 'string') {
            return {
              _type: 'customFeaturedItem',
              _key: obj._key || Math.random().toString(36).substring(2, 12),
              item: {
                _type: 'reference',
                _ref: obj._ref,
              },
            };
          }
          return entry;
        });
        onChange(set(normalized));
      }
      hasCheckedRef.current = true;
      return;
    }

    if (hasCheckedRef.current) return;
    hasCheckedRef.current = true;
    let cancelled = false;

    client
      .fetch<unknown[] | null>(`*[_type == "siteSettings"][0].featuredContent`)
      .then((legacyItems) => {
        if (cancelled) return;
        if (Array.isArray(legacyItems) && legacyItems.length > 0) {
          const normalized = legacyItems.map((entry) => {
            const obj = entry as { _type?: string; _ref?: string; _key?: string };
            if (obj && obj._type === 'reference' && typeof obj._ref === 'string') {
              return {
                _type: 'customFeaturedItem',
                _key: obj._key || Math.random().toString(36).substring(2, 12),
                item: {
                  _type: 'reference',
                  _ref: obj._ref,
                },
              };
            }
            return entry;
          });
          onChange(set(normalized));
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
