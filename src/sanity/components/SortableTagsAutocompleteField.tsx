'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Card, Flex, Menu, MenuItem, Popover, Text } from '@sanity/ui';

const DragGripIcon = () => (
  <svg
    width="8"
    height="12"
    viewBox="0 0 8 12"
    fill="currentColor"
    aria-hidden="true"
    style={{ opacity: 0.4, flexShrink: 0 }}
  >
    <circle cx="2" cy="2.5" r="1" />
    <circle cx="6" cy="2.5" r="1" />
    <circle cx="2" cy="6" r="1" />
    <circle cx="6" cy="6" r="1" />
    <circle cx="2" cy="9.5" r="1" />
    <circle cx="6" cy="9.5" r="1" />
  </svg>
);

interface DropTarget {
  index: number;
  side: 'before' | 'after';
}

export interface SortableTagsAutocompleteFieldProps {
  id: string;
  tags: string[];
  suggestions: string[];
  readOnly?: boolean;
  splitOnComma?: boolean;
  placeholder: string;
  onChangeTags: (nextTags: string[]) => void;
}

function parseIncoming(raw: string, splitOnComma: boolean): string[] {
  const parts = splitOnComma ? raw.split(',') : [raw];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of parts) {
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
 * Felles tag-input med autofullføring, klikk/scroll-støtte og dra-og-slipp sortering av brikker.
 * Brukes av både ArrayTagsAutocompleteInput (string[]) og MultiNameTagsInput (kommaseparert string).
 */
export default function SortableTagsAutocompleteField({
  id,
  tags,
  suggestions,
  readOnly = false,
  splitOnComma = true,
  placeholder,
  onChangeTags,
}: SortableTagsAutocompleteFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState('');
  const draftRef = useRef(draft);
  const [isOpen, setIsOpen] = useState(false);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const dropTargetRef = useRef<DropTarget | null>(null);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const addTag = useCallback(
    (rawInput: string) => {
      if (readOnly) return;
      const incoming = parseIncoming(rawInput, splitOnComma);
      if (incoming.length === 0) return;

      const existingKeys = new Set(tags.map((t) => t.toLowerCase()));
      const merged = [...tags];
      for (const item of incoming) {
        if (!existingKeys.has(item.toLowerCase())) {
          existingKeys.add(item.toLowerCase());
          merged.push(item);
        }
      }
      onChangeTags(merged);
      setDraft('');
    },
    [readOnly, splitOnComma, tags, onChangeTags]
  );

  const removeTag = useCallback(
    (tagToRemove: string) => {
      if (readOnly) return;
      const next = tags.filter((t) => t.toLowerCase() !== tagToRemove.toLowerCase());
      onChangeTags(next);
    },
    [readOnly, tags, onChangeTags]
  );

  const reorderTags = useCallback(
    (fromIndex: number, target: DropTarget) => {
      if (readOnly) return;
      const insertIndex = target.side === 'after' ? target.index + 1 : target.index;
      if (insertIndex === fromIndex || insertIndex === fromIndex + 1) return;

      const next = [...tags];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return;
      const adjustedIndex = fromIndex < insertIndex ? insertIndex - 1 : insertIndex;
      next.splice(adjustedIndex, 0, moved);
      onChangeTags(next);
    },
    [readOnly, tags, onChangeTags]
  );

  // Lukk nedtrekksmenyen kun ved klikk utenfor både feltet og den portalerte menyen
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
      if (draftRef.current.trim()) {
        addTag(draftRef.current);
      }
      setIsOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [isOpen, addTag]);

  const filteredSuggestions = useMemo(() => {
    const selectedKeys = new Set(tags.map((t) => t.toLowerCase()));
    const q = draft.trim().toLowerCase();
    return suggestions.filter((s) => {
      const key = s.toLowerCase();
      if (selectedKeys.has(key)) return false;
      return q ? key.includes(q) : true;
    });
  }, [suggestions, tags, draft]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    if (e.key === 'Enter' || (splitOnComma && e.key === ',')) {
      e.preventDefault();
      if (draft.trim()) {
        addTag(draft);
      }
    } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Tab') {
      if (draft.trim()) {
        addTag(draft);
      }
      setIsOpen(false);
    }
  };

  const resetDrag = useCallback(() => {
    dragIndexRef.current = null;
    dropTargetRef.current = null;
    setDragIndex(null);
    setDropTarget(null);
  }, []);

  const canReorder = !readOnly && tags.length > 1;

  const commitDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const from = dragIndexRef.current;
      const target = dropTargetRef.current;
      if (from !== null && target !== null) {
        reorderTags(from, target);
      }
      resetDrag();
    },
    [reorderTags, resetDrag]
  );

  return (
    <div ref={containerRef}>
      <Popover
        content={
          <Menu ref={menuRef} style={{ maxHeight: '240px', overflowY: 'auto' }}>
            {filteredSuggestions.map((suggestion) => (
              <MenuItem
                key={suggestion}
                text={suggestion}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  addTag(suggestion);
                  inputRef.current?.focus();
                }}
              />
            ))}
          </Menu>
        }
        open={isOpen && dragIndex === null && !readOnly && filteredSuggestions.length > 0}
        portal
        matchReferenceWidth
        constrainSize
        placement="bottom-start"
        fallbackPlacements={['top-start']}
      >
        <Card
          border
          radius={2}
          padding={2}
          tone={readOnly ? 'transparent' : 'default'}
          style={{ cursor: readOnly ? 'default' : 'text' }}
          onDragOver={(e) => {
            if (dragIndexRef.current === null) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';
          }}
          onDrop={commitDrop}
          onClick={() => {
            if (!readOnly) {
              inputRef.current?.focus();
              setIsOpen(true);
            }
          }}
        >
          <Flex wrap="wrap" align="center" gap={2}>
            {tags.map((tag, index) => {
              const isDragging = dragIndex === index;
              const isNoOpBefore =
                dragIndex !== null && (index === dragIndex || index === dragIndex + 1);
              const isNoOpAfter =
                dragIndex !== null && (index + 1 === dragIndex || index === dragIndex);
              const showBeforeIndicator =
                dropTarget?.index === index && dropTarget.side === 'before' && !isNoOpBefore;
              const showAfterIndicator =
                dropTarget?.index === index && dropTarget.side === 'after' && !isNoOpAfter;

              return (
                <div
                  key={tag}
                  draggable={canReorder}
                  onDragStart={(e) => {
                    if (!canReorder) return;
                    e.stopPropagation();
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(index));
                    dragIndexRef.current = index;
                    setDragIndex(index);
                    setIsOpen(false);
                  }}
                  onDragOver={(e) => {
                    if (dragIndexRef.current === null) return;
                    e.preventDefault();
                    e.stopPropagation();
                    e.dataTransfer.dropEffect = 'move';
                    const rect = e.currentTarget.getBoundingClientRect();
                    const side: 'before' | 'after' =
                      e.clientX > rect.left + rect.width / 2 ? 'after' : 'before';
                    const prev = dropTargetRef.current;
                    if (!prev || prev.index !== index || prev.side !== side) {
                      const nextTarget: DropTarget = { index, side };
                      dropTargetRef.current = nextTarget;
                      setDropTarget(nextTarget);
                    }
                  }}
                  onDrop={commitDrop}
                  onDragEnd={resetDrag}
                  title={canReorder ? 'Dra for å endre rekkefølge' : undefined}
                  style={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    opacity: isDragging ? 0.4 : 1,
                    cursor: canReorder ? (isDragging ? 'grabbing' : 'grab') : 'default',
                    transition: 'opacity 120ms ease',
                  }}
                >
                  {showBeforeIndicator && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: '-5px',
                        top: '2px',
                        bottom: '2px',
                        width: '2px',
                        borderRadius: '1px',
                        backgroundColor: 'var(--card-focus-ring-color, #2563eb)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  <Card
                    radius={2}
                    paddingLeft={2}
                    paddingRight={1}
                    paddingY={1}
                    tone="transparent"
                    border
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      userSelect: 'none',
                    }}
                  >
                    {canReorder && <DragGripIcon />}
                    <Text size={1}>{tag}</Text>
                    {!readOnly && (
                      <Button
                        type="button"
                        mode="bleed"
                        padding={1}
                        fontSize={0}
                        text="×"
                        draggable={false}
                        aria-label={`Fjern ${tag}`}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTag(tag);
                        }}
                      />
                    )}
                  </Card>
                  {showAfterIndicator && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        right: '-5px',
                        top: '2px',
                        bottom: '2px',
                        width: '2px',
                        borderRadius: '1px',
                        backgroundColor: 'var(--card-focus-ring-color, #2563eb)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                </div>
              );
            })}

            {!readOnly && (
              <Box
                flex={1}
                style={{ minWidth: '140px' }}
                onDragOver={(e) => {
                  if (dragIndexRef.current === null || tags.length === 0) return;
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = 'move';
                  const lastIdx = tags.length - 1;
                  const prev = dropTargetRef.current;
                  if (!prev || prev.index !== lastIdx || prev.side !== 'after') {
                    const nextTarget: DropTarget = { index: lastIdx, side: 'after' };
                    dropTargetRef.current = nextTarget;
                    setDropTarget(nextTarget);
                  }
                }}
              >
                <input
                  ref={inputRef}
                  id={id}
                  type="text"
                  value={draft}
                  onFocus={() => setIsOpen(true)}
                  onChange={(e) => {
                    setDraft(e.currentTarget.value);
                    setIsOpen(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={tags.length === 0 ? placeholder : 'Legg til flere...'}
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontSize: '0.9375rem',
                    lineHeight: '1.4',
                    padding: '2px 4px',
                    color: 'inherit',
                  }}
                />
              </Box>
            )}
          </Flex>
        </Card>
      </Popover>
    </div>
  );
}
