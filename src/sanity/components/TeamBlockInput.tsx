'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ObjectInputProps, set, unset } from 'sanity';
import { Card, Stack, Text } from '@sanity/ui';

interface TeamBlockValue {
  items?: string[];
  members?: Array<{ name?: string }>;
}

/**
 * Migrerer automatisk eventuelle gamle navn fra det utgåtte feltet `members`
 * inn i det nye `items`-feltet (Ansatte) og rydder bort `members`,
 * slik at det kun finnes ett Ansatte-felt uten duplikater eller ekstra "+ Add item"-knapp.
 */
export default function TeamBlockInput(props: ObjectInputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  const hasMigratedRef = useRef(false);
  const [migratedNotice, setMigratedNotice] = useState(false);

  useEffect(() => {
    if (hasMigratedRef.current || readOnly || !value) return;

    const block = value as TeamBlockValue;
    const legacyMembers = Array.isArray(block.members)
      ? block.members
          .map((m) => (typeof m?.name === 'string' ? m.name.trim() : ''))
          .filter(Boolean)
      : [];

    if (legacyMembers.length === 0) {
      hasMigratedRef.current = true;
      return;
    }

    hasMigratedRef.current = true;

    const existingItems = Array.isArray(block.items)
      ? block.items.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];

    const seen = new Set(existingItems.map((n) => n.toLowerCase()));
    const merged = [...existingItems];
    for (const name of legacyMembers) {
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(name);
      }
    }

    onChange([set(merged, ['items']), unset(['members'])]);

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setMigratedNotice(true);
    });
    return () => {
      cancelled = true;
    };
  }, [value, onChange, readOnly]);

  return (
    <Stack space={3}>
      {migratedNotice && (
        <Card padding={3} radius={2} tone="primary" border>
          <Text size={1}>
            Eksisterende navn ble automatisk flyttet inn i Ansatte-feltet under. Klikk{' '}
            <strong>Publish</strong> for å lagre oppryddingen.
          </Text>
        </Card>
      )}
      {renderDefault(props)}
    </Stack>
  );
}
