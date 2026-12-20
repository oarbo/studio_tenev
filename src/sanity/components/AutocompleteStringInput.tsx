'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StringInputProps, set, unset, useClient, useFormValue } from 'sanity';
import { TextInput, Popover, Menu, MenuItem, Box, Text, Button } from '@sanity/ui';
import { apiVersion } from '../env';

// Innebygd SVG-pil for stabilitet
const ChevronIcon = () => (
  <svg
    viewBox="0 0 25 25"
    fill="none"
    width="1em"
    height="1em"
    stroke="currentColor"
    strokeWidth="1.2"
  >
    <path d="M7 10L12.5 15.5L18 10" />
  </svg>
);

export default function AutocompleteStringInput(props: StringInputProps) {
  const { value, onChange, schemaType, path, id, readOnly } = props;
  const client = useClient({ apiVersion });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const fieldName = path[path.length - 1] as string;
  const documentType = useFormValue(['_type']) as string;

  useEffect(() => {
    let isMounted = true;
    const fetchSuggestions = async () => {
      if (!fieldName || !documentType || !/^[a-zA-Z0-9_]+$/.test(fieldName)) return;

      const query = `array::unique(*[_type == $documentType && defined(${fieldName})].${fieldName})`;
      try {
        const results = await client.fetch(query, { documentType });
        if (isMounted && Array.isArray(results)) {
          const unique = results
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .sort((a, b) => a.localeCompare(b, 'nb'));
          setSuggestions(unique);
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchSuggestions();
    return () => {
      isMounted = false;
    };
  }, [client, fieldName, documentType]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (containerRef.current?.contains(target) || menuRef.current?.contains(target))
      ) {
        return;
      }
      setIsOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [isOpen]);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.currentTarget.value;
      onChange(nextValue ? set(nextValue) : unset());
      setIsOpen(true);
    },
    [onChange]
  );

  const handleSelect = useCallback(
    (suggestion: string) => {
      onChange(set(suggestion));
      setIsOpen(false);
    },
    [onChange]
  );

  const filteredSuggestions = useMemo(() => {
    const currentValue = (value as string) || '';
    if (!currentValue) return suggestions;
    return suggestions.filter((s) => s.toLowerCase().includes(currentValue.toLowerCase()));
  }, [suggestions, value]);

  return (
    <div ref={containerRef}>
      <Popover
        content={
          <Menu ref={menuRef} style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {filteredSuggestions.length === 0 ? (
              <Box padding={3}>
                <Text size={1} muted>
                  Ingen forslag funnet
                </Text>
              </Box>
            ) : (
              filteredSuggestions.map((suggestion) => (
                <MenuItem
                  key={suggestion}
                  text={suggestion}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(suggestion)}
                />
              ))
            )}
          </Menu>
        }
        open={isOpen && !readOnly}
        portal
        matchReferenceWidth
        constrainSize
        placement="bottom-start"
        fallbackPlacements={['top-start']}
      >
        <Box>
          <TextInput
            id={id || fieldName}
            value={value || ''}
            readOnly={readOnly}
            onChange={handleChange}
            onFocus={() => setIsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || e.key === 'Tab') {
                setIsOpen(false);
              }
            }}
            placeholder={
              schemaType.placeholder ||
              `Skriv inn eller velg ${schemaType.title?.toLowerCase() || ''}...`
            }
            suffix={
              <Button
                type="button"
                icon={ChevronIcon}
                mode="bleed"
                padding={2}
                disabled={readOnly}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setIsOpen((prev) => !prev)}
              />
            }
          />
        </Box>
      </Popover>
    </div>
  );
}
