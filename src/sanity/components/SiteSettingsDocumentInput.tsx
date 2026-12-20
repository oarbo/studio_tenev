'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ObjectInputProps, set, useClient } from 'sanity';
import { Button, Card, Flex, Stack, Text } from '@sanity/ui';
import { apiVersion } from '../env';

const DEFAULT_LINKEDIN_URL = 'https://no.linkedin.com/company/studio-tenev';
const DEFAULT_SPOTIFY_URL =
  'https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437';

interface LegacyStudioContact {
  studioName?: string;
  address?: string;
  orgNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  instagram?: string;
}

const CONTACT_KEYS: Array<keyof LegacyStudioContact> = [
  'studioName',
  'address',
  'orgNumber',
  'contactEmail',
  'contactPhone',
  'instagram',
];

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

/**
 * Dokument-wrapper for Site Settings som:
 * 1) Automatisk importerer eksisterende kontaktinfo fra Studio + standardlenker (LinkedIn/Spotify)
 *    første gang Site Settings åpnes uten kontaktdata, slik at ingenting må skrives inn på nytt.
 * 2) Tilbyr en valgfri 1-klikks knapp dersom noen felter fortsatt mangler men finnes på Studio.
 */
export default function SiteSettingsDocumentInput(props: ObjectInputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  const client = useClient({ apiVersion });
  const hasCheckedRef = useRef(false);
  const [importedNotice, setImportedNotice] = useState(false);
  const [legacyData, setLegacyData] = useState<LegacyStudioContact | null>(null);

  const doc = useMemo<Record<string, unknown>>(
    () => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {}),
    [value]
  );

  const hasAnyContactOrSocial =
    CONTACT_KEYS.some((key) => isNonEmptyString(doc[key])) ||
    isNonEmptyString(doc.linkedin) ||
    isNonEmptyString(doc.spotify);

  const buildMissingPatches = useCallback(
    (source: LegacyStudioContact, includeDefaultSocials: boolean) => {
      const patches = [];
      for (const key of CONTACT_KEYS) {
        if (!isNonEmptyString(doc[key]) && isNonEmptyString(source[key])) {
          patches.push(set(source[key]!.trim(), [key]));
        }
      }
      if (includeDefaultSocials) {
        if (!isNonEmptyString(doc.linkedin)) {
          patches.push(set(DEFAULT_LINKEDIN_URL, ['linkedin']));
        }
        if (!isNonEmptyString(doc.spotify)) {
          patches.push(set(DEFAULT_SPOTIFY_URL, ['spotify']));
        }
      }
      return patches;
    },
    [doc]
  );

  useEffect(() => {
    if (hasCheckedRef.current || readOnly || !value) return;
    hasCheckedRef.current = true;
    let cancelled = false;

    client
      .fetch<LegacyStudioContact | null>(
        `*[_type == "studio"][0] { studioName, address, orgNumber, contactEmail, contactPhone, instagram }`
      )
      .then((studio) => {
        if (cancelled || !studio) return;

        if (!hasAnyContactOrSocial) {
          const patches = buildMissingPatches(studio, true);
          if (patches.length > 0) {
            onChange(patches);
            setImportedNotice(true);
          }
        } else {
          setLegacyData(studio);
        }
      })
      .catch((err) => {
        console.error('Kunne ikke hente eksisterende kontaktinfo fra Studio:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [client, onChange, readOnly, value, hasAnyContactOrSocial, buildMissingPatches]);

  const missingFromStudio = legacyData
    ? CONTACT_KEYS.filter(
        (key) => !isNonEmptyString(doc[key]) && isNonEmptyString(legacyData[key])
      )
    : [];

  const handleManualImport = () => {
    if (!legacyData || readOnly) return;
    const patches = buildMissingPatches(legacyData, !isNonEmptyString(doc.linkedin) && !isNonEmptyString(doc.spotify));
    if (patches.length > 0) {
      onChange(patches);
      setImportedNotice(true);
    }
  };

  return (
    <Stack space={4}>
      {importedNotice && (
        <Card padding={3} radius={2} tone="primary" border>
          <Text size={1}>
            Eksisterende kontaktinfo og lenker ble automatisk hentet fra Studio. Se over feltene og
            klikk <strong>Publish</strong> for å lagre i Site Settings.
          </Text>
        </Card>
      )}
      {!importedNotice && !readOnly && missingFromStudio.length > 0 && (
        <Card padding={3} radius={2} tone="transparent" border>
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Text size={1} muted>
              Det finnes eksisterende kontaktfelt på Studio som ikke er fylt ut her ennå.
            </Text>
            <Button
              type="button"
              text="Hent manglende felter fra Studio"
              mode="ghost"
              tone="primary"
              fontSize={1}
              padding={2}
              onClick={handleManualImport}
            />
          </Flex>
        </Card>
      )}
      {renderDefault(props)}
    </Stack>
  );
}
