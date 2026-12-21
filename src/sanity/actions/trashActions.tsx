'use client';

import React, { useState } from 'react';
import {
  DocumentActionComponent,
  DocumentActionProps,
  DocumentBadgeComponent,
  DocumentBadgeProps,
  useClient,
} from 'sanity';
import { apiVersion } from '../env';

const TRASHABLE_TYPES = new Set(['project', 'news']);

const TrashIcon = () => (
  <svg
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

const RestoreIcon = () => (
  <svg
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

/**
 * Myk sletting: flytter prosjekt eller nyhetssak til Papirkurven i stedet for
 * permanent sletting. Skjules umiddelbart fra nettsiden og kan gjenopprettes med ett klikk.
 */
const MoveToTrashAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const { id, type, draft, published, onComplete } = props;
  const client = useClient({ apiVersion });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [working, setWorking] = useState(false);

  if (!TRASHABLE_TYPES.has(type)) return null;

  const doc = (draft || published) as { trashed?: boolean; title?: string } | null;
  if (!doc || doc.trashed === true) return null;

  const baseId = id.replace(/^drafts\./, '');
  const title = doc.title || 'dette dokumentet';

  const handleConfirm = async () => {
    setWorking(true);
    try {
      const now = new Date().toISOString();
      let tx = client.transaction();
      if (published) {
        tx = tx.patch(baseId, (p) => p.set({ trashed: true, trashedAt: now }));
      }
      if (draft) {
        tx = tx.patch(`drafts.${baseId}`, (p) => p.set({ trashed: true, trashedAt: now }));
      }
      await tx.commit();
      setDialogOpen(false);
      onComplete();
    } catch (err) {
      console.error('Kunne ikke flytte dokument til papirkurv:', err);
      setWorking(false);
    }
  };

  return {
    label: working ? 'Flytter...' : 'Slett (flytt til papirkurv)',
    icon: TrashIcon,
    tone: 'critical',
    shortcut: 'Ctrl+Alt+D',
    disabled: working,
    onHandle: () => setDialogOpen(true),
    dialog: dialogOpen
      ? {
          type: 'confirm',
          tone: 'critical',
          message: `Flytte «${title}» til Papirkurven? Dokumentet fjernes fra nettsiden, men kan gjenopprettes eller slettes permanent fra Papirkurven.`,
          confirmButtonText: working ? 'Flytter...' : 'Flytt til papirkurv',
          cancelButtonText: 'Avbryt',
          onCancel: () => {
            setDialogOpen(false);
            onComplete();
          },
          onConfirm: handleConfirm,
        }
      : undefined,
  };
};
MoveToTrashAction.action = 'delete';

/**
 * Gjenoppretter et dokument fra Papirkurven tilbake til Work eller News.
 */
const RestoreFromTrashAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const { id, type, draft, published, onComplete } = props;
  const client = useClient({ apiVersion });
  const [working, setWorking] = useState(false);

  if (!TRASHABLE_TYPES.has(type)) return null;

  const doc = (draft || published) as { trashed?: boolean } | null;
  if (!doc || doc.trashed !== true) return null;

  const baseId = id.replace(/^drafts\./, '');

  return {
    label: working ? 'Gjenoppretter...' : 'Gjenopprett fra papirkurv',
    icon: RestoreIcon,
    tone: 'positive',
    disabled: working,
    onHandle: async () => {
      setWorking(true);
      try {
        let tx = client.transaction();
        if (published) {
          tx = tx.patch(baseId, (p) => p.set({ trashed: false }).unset(['trashedAt']));
        }
        if (draft) {
          tx = tx.patch(`drafts.${baseId}`, (p) => p.set({ trashed: false }).unset(['trashedAt']));
        }
        await tx.commit();
        onComplete();
      } catch (err) {
        console.error('Kunne ikke gjenopprette dokument:', err);
        setWorking(false);
      }
    },
  };
};

/**
 * Wrapper rundt Sanitys innebygde Delete-handling slik at permanent sletting
 * kun tilbys når dokumentet allerede ligger i Papirkurven.
 */
function createPermanentDeleteAction(
  OriginalDeleteAction: DocumentActionComponent
): DocumentActionComponent {
  const PermanentDeleteAction: DocumentActionComponent = (props: DocumentActionProps) => {
    const doc = (props.draft || props.published) as { trashed?: boolean } | null;
    if (!doc || doc.trashed !== true) return null;

    const original = OriginalDeleteAction(props);
    if (!original) return null;

    return {
      ...original,
      label: 'Slett permanent',
    };
  };
  PermanentDeleteAction.action = 'delete';
  return PermanentDeleteAction;
}

export function resolveTrashDocumentActions(
  prev: DocumentActionComponent[],
  context: { schemaType: string }
): DocumentActionComponent[] {
  if (!TRASHABLE_TYPES.has(context.schemaType)) {
    return prev;
  }

  const mapped = prev.map((action) => {
    if (action.action === 'delete') {
      return createPermanentDeleteAction(action);
    }
    return action;
  });

  // Plasser «Slett (flytt til papirkurv)» direkte på den konvensjonelle Delete-plassen,
  // og «Slett permanent» / «Gjenopprett fra papirkurv» når dokumentet ligger i Papirkurven.
  const deleteIdx = mapped.findIndex((action) => action.action === 'delete');
  if (deleteIdx >= 0) {
    mapped.splice(deleteIdx, 0, MoveToTrashAction);
  } else {
    mapped.push(MoveToTrashAction);
  }

  return [RestoreFromTrashAction, ...mapped];
}

export const TrashedBadge: DocumentBadgeComponent = (props: DocumentBadgeProps) => {
  const doc = (props.draft || props.published) as { trashed?: boolean } | null;
  if (!doc || doc.trashed !== true) return null;

  return {
    label: 'Papirkurv',
    title: 'Dette dokumentet ligger i Papirkurven og er skjult fra nettsiden',
    color: 'danger',
  };
};

export function resolveTrashDocumentBadges(
  prev: DocumentBadgeComponent[],
  context: { schemaType: string }
): DocumentBadgeComponent[] {
  if (!TRASHABLE_TYPES.has(context.schemaType)) {
    return prev;
  }
  return [TrashedBadge, ...prev];
}
