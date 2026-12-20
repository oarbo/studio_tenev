'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrayOfPrimitivesInputProps,
  set,
  unset,
  useClient,
  useFormValue,
} from 'sanity';
import { apiVersion } from '../env';
import SortableTagsAutocompleteField from './SortableTagsAutocompleteField';

/**
 * Tag-basert input for string[]-felter (Type/Tags, Team, Ansatte, Tidligere ansatte)
 * med brikker, autofullføring og dra-og-slipp sortering.
 * Lagres som native string[] for 100 % bakoverkompatibilitet med eksisterende Sanity-data.
 */
export default function ArrayTagsAutocompleteInput(props: ArrayOfPrimitivesInputProps) {
  const { value, onChange, path, id, readOnly } = props;
  const client = useClient({ apiVersion });
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const fieldName = String(path[path.length - 1] ?? '');
  const documentType = useFormValue(['_type']) as string;
  const isTopLevelField = path.length === 1;

  // På prosjektnivå (type, team) er komma naturlig skilletegn; i Studio-blokker kan navn inneholde tittel etter komma
  const splitOnComma = isTopLevelField;

  const tags = useMemo<string[]>(() => {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of value) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(trimmed);
      }
    }
    return out;
  }, [value]);

  useEffect(() => {
    let isMounted = true;
    const fetchSuggestions = async () => {
      if (!fieldName || !documentType || !/^[a-zA-Z0-9_]+$/.test(fieldName)) return;

      try {
        let results: unknown[] = [];

        if (isTopLevelField && fieldName === 'team' && documentType === 'project') {
          const payload = await client.fetch<{
            projectTeam?: string[];
            studioTeam?: string[];
            studioLegacyMembers?: string[];
          }>(
            `{
              "projectTeam": array::unique(*[_type == "project" && defined(team)].team[]),
              "studioTeam": array::unique(*[_type == "studio"][0].contentBlocks[_type in ["teamBlock", "peopleListBlock"]].items[]),
              "studioLegacyMembers": array::unique(*[_type == "studio"][0].contentBlocks[_type == "teamBlock"].members[].name)
            }`
          );
          results = [
            ...(payload?.projectTeam || []),
            ...(payload?.studioTeam || []),
            ...(payload?.studioLegacyMembers || []),
          ];
        } else if (isTopLevelField) {
          const query = `array::unique(*[_type == $documentType && defined(${fieldName})].${fieldName}[])`;
          results = await client.fetch<unknown[]>(query, { documentType });
        } else if (documentType === 'studio' && fieldName === 'items') {
          const payload = await client.fetch<{
            projectTeam?: string[];
            studioItems?: string[];
            studioLegacyMembers?: string[];
          }>(
            `{
              "projectTeam": array::unique(*[_type == "project" && defined(team)].team[]),
              "studioItems": array::unique(*[_type == "studio"][0].contentBlocks[_type in ["teamBlock", "peopleListBlock"]].items[]),
              "studioLegacyMembers": array::unique(*[_type == "studio"][0].contentBlocks[_type == "teamBlock"].members[].name)
            }`
          );
          results = [
            ...(payload?.studioItems || []),
            ...(payload?.studioLegacyMembers || []),
            ...(payload?.projectTeam || []),
          ];
        }

        if (!isMounted || !Array.isArray(results)) return;

        const seen = new Set<string>();
        const uniqueValues: string[] = [];
        for (const entry of results) {
          if (typeof entry !== 'string') continue;
          const trimmed = entry.trim();
          if (!trimmed) continue;
          const key = trimmed.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            uniqueValues.push(trimmed);
          }
        }
        uniqueValues.sort((a, b) => a.localeCompare(b, 'nb'));
        setSuggestions(uniqueValues);
      } catch (error) {
        console.error(error);
      }
    };

    fetchSuggestions();
    return () => {
      isMounted = false;
    };
  }, [client, fieldName, documentType, isTopLevelField]);

  const handleChangeTags = useCallback(
    (nextTags: string[]) => {
      if (nextTags.length === 0) {
        onChange(unset());
      } else {
        onChange(set(nextTags));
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
      splitOnComma={splitOnComma}
      placeholder={
        fieldName === 'type'
          ? 'Skriv type/tag og trykk Enter...'
          : 'Skriv navn og trykk Enter...'
      }
      onChangeTags={handleChangeTags}
    />
  );
}
