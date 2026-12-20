'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { InputProps, set, unset, useClient } from 'sanity';
import { Button, Card, Flex, Text } from '@sanity/ui';
import { apiVersion } from '../env';

interface HistoryEntry {
  stack: Record<string, unknown>[];
  index: number;
}

const MAX_HISTORY = 40;
const TEXT_DEBOUNCE_MS = 600;

// Beholder angre-historikk per dokument gjennom hele økten, også ved fane-/dokumentbytte
const documentHistoryStore = new Map<string, HistoryEntry>();

const IGNORED_UNDO_KEYS = new Set(['trashed', 'trashedAt']);

function stripSystemFields(doc: unknown): Record<string, unknown> {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return {};
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(doc as Record<string, unknown>)) {
    if (key.startsWith('_') || IGNORED_UNDO_KEYS.has(key)) continue;
    result[key] = val;
  }
  return JSON.parse(JSON.stringify(result)) as Record<string, unknown>;
}

function stableSerialize(obj: Record<string, unknown>): string {
  return JSON.stringify(obj);
}

/**
 * Sjekker om en endring er strukturell (f.eks. slettet/lagt til modul i Sidebygger,
 * bilde i karusell, tag, eller slettet felt) slik at den lagres umiddelbart i stedet
 * for å debounces sammen med tastetrykk.
 */
function isStructuralChange(
  prev: Record<string, unknown>,
  next: Record<string, unknown>
): boolean {
  const allKeys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const key of allKeys) {
    const a = prev[key];
    const b = next[key];
    if ((a === undefined) !== (b === undefined)) return true;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b)) return true;
      if (a.length !== b.length) return true;
    }
  }
  return false;
}

const UndoIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </svg>
);

const RedoIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 7v6h-6" />
    <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
  </svg>
);

/**
 * Global dokument-wrapper i Sanity Studio som gir:
 * 1. Tydelige «Angre»- og «Gjør om»-knapper øverst i alle dokumenter (fanger bl.a.
 *    slettede moduler i sidebyggeren, slettede bilder, rekkefølgeendringer og tekst).
 * 2. Tydelig gjenopprettingsbanner dersom dokumentet ligger i Papirkurven.
 */
export default function DocumentUndoWrapper(props: InputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  const client = useClient({ apiVersion });

  const rawDoc = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const rawId = typeof rawDoc._id === 'string' ? rawDoc._id : props.id || 'doc';
  const baseId = rawId.replace(/^drafts\./, '');
  const isTrashed = rawDoc.trashed === true;

  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean; undoCount: number }>({
    canUndo: false,
    canRedo: false,
    undoCount: 0,
  });
  const [restoringTrash, setRestoringTrash] = useState(false);

  const applyingTargetRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestSerializedRef = useRef<string>('');
  const activeDocIdRef = useRef<string>(baseId);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [footerPortalTarget, setFooterPortalTarget] = useState<HTMLElement | null>(null);
  const [hasPaneFooter, setHasPaneFooter] = useState<boolean>(true);

  // Monterer Angre / Gjør om-knappene direkte inn i Sanitys egen bunnlinje (ved siden av Publish)
  useEffect(() => {
    if (readOnly) return;
    const wrapperEl = wrapperRef.current;
    const pane = wrapperEl?.closest<HTMLElement>('[data-testid="document-pane"]');
    const footer = pane?.querySelector<HTMLElement>('[data-testid="pane-footer"]');

    if (!footer) {
      Promise.resolve().then(() => {
        setHasPaneFooter(false);
        setFooterPortalTarget(null);
      });
      return;
    }

    let slotEl: HTMLDivElement | null = null;

    const findActionsBox = (): HTMLElement | null => {
      const divs = footer.querySelectorAll<HTMLElement>('div');
      for (const div of divs) {
        if (div.style.marginLeft === 'auto' && div.style.flexShrink === '0') {
          return div;
        }
      }
      const actionBtn = footer.querySelector<HTMLElement>(
        '[data-testid^="action-"], [data-testid="action-menu-button"]'
      );
      return actionBtn?.parentElement?.closest<HTMLElement>('[data-ui="Flex"]') || null;
    };

    const mountSlot = () => {
      const actionsBox = findActionsBox();
      if (!actionsBox) return false;
      if (slotEl && actionsBox.contains(slotEl)) return true;

      // Rydd opp eventuelle gamle slots i samme footer
      actionsBox.querySelectorAll('[data-st-undo-slot]').forEach((el) => el.remove());

      const nextSlot = document.createElement('div');
      nextSlot.setAttribute('data-st-undo-slot', 'true');
      nextSlot.style.display = 'inline-flex';
      nextSlot.style.alignItems = 'center';
      nextSlot.style.gap = '6px';
      nextSlot.style.marginRight = '6px';
      actionsBox.insertBefore(nextSlot, actionsBox.firstChild);
      slotEl = nextSlot;
      setHasPaneFooter(true);
      setFooterPortalTarget(nextSlot);
      return true;
    };

    Promise.resolve().then(() => {
      mountSlot();
    });

    const observer = new MutationObserver(() => {
      if (!slotEl || !footer.contains(slotEl)) {
        mountSlot();
      }
    });
    observer.observe(footer, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (slotEl && slotEl.parentNode) {
        slotEl.parentNode.removeChild(slotEl);
      }
      slotEl = null;
      setFooterPortalTarget(null);
    };
  }, [baseId, readOnly]);

  const syncMeta = useCallback((docKey: string) => {
    const entry = documentHistoryStore.get(docKey);
    const next = entry
      ? {
          canUndo: entry.index > 0,
          canRedo: entry.index < entry.stack.length - 1,
          undoCount: entry.index,
        }
      : { canUndo: false, canRedo: false, undoCount: 0 };
    Promise.resolve().then(() => {
      if (activeDocIdRef.current === docKey) {
        setHistoryMeta(next);
      }
    });
  }, []);

  // Nullstill ventende timer ved dokumentbytte
  useEffect(() => {
    activeDocIdRef.current = baseId;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    applyingTargetRef.current = null;

    const editable = stripSystemFields(value);
    const serialized = stableSerialize(editable);
    latestSerializedRef.current = serialized;

    if (!documentHistoryStore.has(baseId) && Object.keys(editable).length > 0) {
      documentHistoryStore.set(baseId, { stack: [editable], index: 0 });
    }
    syncMeta(baseId);
  }, [baseId, syncMeta]); // eslint-disable-line react-hooks/exhaustive-deps

  // Registrer endringer i angre-stakken
  useEffect(() => {
    const editable = stripSystemFields(value);
    const serialized = stableSerialize(editable);

    if (serialized === latestSerializedRef.current) return;
    latestSerializedRef.current = serialized;

    // Ignorer ekkoet fra en egen Angre/Gjør om-operasjon
    if (applyingTargetRef.current !== null) {
      if (serialized === applyingTargetRef.current) {
        applyingTargetRef.current = null;
      }
      return;
    }

    const existing = documentHistoryStore.get(baseId);
    if (!existing) {
      if (Object.keys(editable).length > 0) {
        documentHistoryStore.set(baseId, { stack: [editable], index: 0 });
        syncMeta(baseId);
      }
      return;
    }

    const currentSnapshot = existing.stack[existing.index];
    if (currentSnapshot && stableSerialize(currentSnapshot) === serialized) {
      return;
    }

    const commitSnapshot = () => {
      if (activeDocIdRef.current !== baseId) return;
      const entry = documentHistoryStore.get(baseId);
      if (!entry) return;
      const head = entry.stack[entry.index];
      if (head && stableSerialize(head) === serialized) return;

      const nextStack = entry.stack.slice(0, entry.index + 1);
      nextStack.push(editable);
      if (nextStack.length > MAX_HISTORY) {
        nextStack.shift();
      }
      documentHistoryStore.set(baseId, {
        stack: nextStack,
        index: nextStack.length - 1,
      });
      syncMeta(baseId);
    };

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (currentSnapshot && isStructuralChange(currentSnapshot, editable)) {
      commitSnapshot();
    } else {
      debounceTimerRef.current = setTimeout(commitSnapshot, TEXT_DEBOUNCE_MS);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [baseId, syncMeta, value]);

  const applySnapshot = useCallback(
    (target: Record<string, unknown>) => {
      if (readOnly) return;
      const currentEditable = stripSystemFields(value);
      const patches = [];

      const allKeys = new Set([...Object.keys(currentEditable), ...Object.keys(target)]);
      for (const key of allKeys) {
        if (key.startsWith('_') || IGNORED_UNDO_KEYS.has(key)) continue;
        const hasTarget = Object.prototype.hasOwnProperty.call(target, key);
        if (!hasTarget || target[key] === undefined) {
          patches.push(unset([key]));
        } else if (JSON.stringify(currentEditable[key]) !== JSON.stringify(target[key])) {
          patches.push(set(JSON.parse(JSON.stringify(target[key])), [key]));
        }
      }

      if (patches.length === 0) return;

      applyingTargetRef.current = stableSerialize(target);
      onChange(patches);

      // Sikkerhetsventil dersom Sanity normaliserer felt etter patch
      setTimeout(() => {
        applyingTargetRef.current = null;
      }, 400);
    },
    [onChange, readOnly, value]
  );

  const handleUndo = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const entry = documentHistoryStore.get(baseId);
    if (!entry) return;

    // Dersom det finnes en ucommittet tekstendring akkurat nå, lagre den først så Gjør om fungerer
    const currentEditable = stripSystemFields(value);
    const currentSer = stableSerialize(currentEditable);
    const head = entry.stack[entry.index];
    if (head && stableSerialize(head) !== currentSer) {
      const nextStack = entry.stack.slice(0, entry.index + 1);
      nextStack.push(currentEditable);
      if (nextStack.length > MAX_HISTORY) nextStack.shift();
      entry.stack = nextStack;
      entry.index = nextStack.length - 1;
    }

    if (entry.index <= 0) return;
    entry.index -= 1;
    const target = entry.stack[entry.index];
    documentHistoryStore.set(baseId, { ...entry });
    syncMeta(baseId);
    applySnapshot(target);
  }, [applySnapshot, baseId, syncMeta, value]);

  const handleRedo = useCallback(() => {
    const entry = documentHistoryStore.get(baseId);
    if (!entry || entry.index >= entry.stack.length - 1) return;
    entry.index += 1;
    const target = entry.stack[entry.index];
    documentHistoryStore.set(baseId, { ...entry });
    syncMeta(baseId);
    applySnapshot(target);
  }, [applySnapshot, baseId, syncMeta]);

  const handleQuickRestoreFromTrash = useCallback(async () => {
    if (readOnly || restoringTrash) return;
    setRestoringTrash(true);
    try {
      const existing = await client.fetch<Array<{ _id: string }>>(
        `*[_id in [$pubId, $draftId]]{ _id }`,
        { pubId: baseId, draftId: `drafts.${baseId}` }
      );
      if (existing.length > 0) {
        let tx = client.transaction();
        for (const doc of existing) {
          tx = tx.patch(doc._id, (p) => p.set({ trashed: false }).unset(['trashedAt']));
        }
        await tx.commit();
      } else {
        onChange([set(false, ['trashed']), unset(['trashedAt'])]);
      }
    } catch (err) {
      console.error('Kunne ikke gjenopprette dokument fra papirkurven:', err);
    } finally {
      setRestoringTrash(false);
    }
  }, [baseId, client, onChange, readOnly, restoringTrash]);

  const undoButtons = (
    <>
      <Button
        type="button"
        tone="primary"
        mode="default"
        fontSize={1}
        padding={2}
        radius={2}
        icon={UndoIcon}
        text={historyMeta.undoCount > 0 ? `Undo (${historyMeta.undoCount})` : 'Undo'}
        disabled={!historyMeta.canUndo}
        onClick={handleUndo}
      />
      <Button
        type="button"
        tone="primary"
        mode="default"
        fontSize={1}
        padding={2}
        radius={2}
        icon={RedoIcon}
        text="Redo"
        disabled={!historyMeta.canRedo}
        onClick={handleRedo}
      />
    </>
  );

  return (
    <div ref={wrapperRef}>
      {isTrashed && (
        <Card padding={3} marginBottom={4} radius={2} tone="critical" border>
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Text size={1} weight="medium">
              Ligger i Papirkurven — skjult fra nettsiden. Du kan gjenopprette dokumentet eller slette det permanent fra menyen nederst.
            </Text>
            <Button
              type="button"
              tone="positive"
              fontSize={1}
              padding={2}
              text={restoringTrash ? 'Gjenoppretter...' : 'Gjenopprett'}
              disabled={restoringTrash || readOnly}
              onClick={handleQuickRestoreFromTrash}
            />
          </Flex>
        </Card>
      )}

      {renderDefault(props)}

      {!readOnly && footerPortalTarget && createPortal(undoButtons, footerPortalTarget)}

      {!readOnly && !hasPaneFooter && (
        <div
          style={{
            position: 'sticky',
            bottom: '12px',
            zIndex: 12,
            marginTop: '24px',
            display: 'flex',
            justifyContent: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          <Flex align="center" gap={2} style={{ pointerEvents: 'auto' }}>
            {undoButtons}
          </Flex>
        </div>
      )}
    </div>
  );
}
