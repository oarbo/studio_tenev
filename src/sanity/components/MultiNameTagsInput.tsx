'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StringInputProps, set, unset, useClient, useFormValue } from 'sanity';
import { apiVersion } from '../env';
import SortableTagsAutocompleteField from './SortableTagsAutocompleteField';

function parseNames(raw?: string): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Tag-basert fler-navns input (Oppdragsgiver, Entreprenør, Fotograf, Rendring)
 * med brikker, autofullføring og dra-og-slipp sortering.
 * Lagres som kommaseparert streng for 100 % bakoverkompatibilitet med eksisterende dokumenter.
 */
export default function MultiNameTagsInput(props: StringInputProps) {
  const { value, onChange, schemaType, path, id, readOnly } = props;
  const client = useClient({ apiVersion });
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const fieldName = path[path.length - 1] as string;
  const documentType = useFormValue(['_type']) as string;

  const tags = useMemo(() => parseNames(value), [value]);

  useEffect(() => {
    let isMounted = true;
    const fetchSuggestions = async () => {
      if (!fieldName || !documentType || !/^[a-zA-Z0-9_]+$/.test(fieldName)) return;

      const query = `array::unique(*[_type == $documentType && defined(${fieldName})].${fieldName})`;
      try {
        const results = await client.fetch<unknown[]>(query, { documentType });
        if (!isMounted || !Array.isArray(results)) return;

        const seen = new Set<string>();
        const uniqueNames: string[] = [];
        for (const entry of results) {
          const items = Array.isArray(entry)
            ? entry.filter((x): x is string => typeof x === 'string')
            : typeof entry === 'string'
            ? entry.split(',')
            : [];
          for (const rawName of items) {
            const trimmed = rawName.trim();
            if (!trimmed) continue;
            const key = trimmed.toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              uniqueNames.push(trimmed);
            }
          }
        }
        uniqueNames.sort((a, b) => a.localeCompare(b, 'nb'));
        setSuggestions(uniqueNames);
      } catch (error) {
        console.error(error);
      }
    };
    fetchSuggestions();
    return () => {
      isMounted = false;
    };
  }, [client, fieldName, documentType]);

  const handleChangeTags = useCallback(
    (nextTags: string[]) => {
      if (nextTags.length === 0) {
        onChange(unset());
      } else {
        onChange(set(nextTags.join(', ')));
      }
    },
    [onChange]
  );

  return (
    <SortableTagsAutocompleteField
      id={id || fieldName}
      tags={tags}
      suggestions={suggestions}
      readOnly={readOnly}
      splitOnComma={true}
      placeholder={schemaType.placeholder || 'Skriv navn og trykk Enter...'}
      onChangeTags={handleChangeTags}
    />
  );
}
