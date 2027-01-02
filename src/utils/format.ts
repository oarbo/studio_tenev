import type { PortableTextBlock } from '@portabletext/types';

/**
 * Formaterer teamliste til «Navn 1, Navn 2 & Navn 3».
 */
export function formatTeamList(team?: string[] | string): string {
  if (!team) return '';

  const rawList = Array.isArray(team) ? team : [team];
  const names: string[] = [];

  for (const item of rawList) {
    if (typeof item === 'string') {
      const parts = item
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      names.push(...parts);
    }
  }

  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;

  const allExceptLast = names.slice(0, -1).join(', ');
  const last = names[names.length - 1];
  return `${allExceptLast} & ${last}`;
}

/**
 * Trekker ut ren tekst fra Sanity Portable Text-blokker (f.eks. for metadata, utdrag og oversettelse).
 */
export function extractPlainTextFromBlocks(
  blocks?: PortableTextBlock[] | unknown,
  separator: string = ' '
): string {
  if (!Array.isArray(blocks)) return '';
  return blocks
    .map((block) => {
      if (
        !block ||
        typeof block !== 'object' ||
        (block as { _type?: string })._type !== 'block' ||
        !Array.isArray((block as { children?: unknown[] }).children)
      ) {
        return '';
      }
      const children = (block as { children: Array<{ text?: unknown }> }).children;
      return children
        .map((child) => (typeof child?.text === 'string' ? child.text : ''))
        .join('')
        .trim();
    })
    .filter(Boolean)
    .join(separator);
}

/**
 * Felles kolonneklasser og responsive bildestørrelser for sidebygger-blokker.
 */
export function getContentGridClassAndSizes(
  size?: string,
  options?: { fullBleedOnDesktop?: boolean }
): { gridClass: string; sizes: string } {
  if (size === 'full') {
    return {
      gridClass: options?.fullBleedOnDesktop
        ? 'col-span-full md:full-bleed-block'
        : 'col-span-full',
      sizes: '100vw',
    };
  }
  if (size === 'large' || size === '8' || size === 'cols8') {
    return {
      gridClass: 'md:col-span-12 xl:col-start-3 xl:col-span-8',
      sizes: '(max-width: 1279px) 100vw, 85vw',
    };
  }
  if (size === 'medium' || size === '6' || size === 'cols6') {
    return {
      gridClass: 'md:col-span-12 xl:col-start-4 xl:col-span-6',
      sizes: '(max-width: 1279px) 100vw, 67vw',
    };
  }
  if (size === 'small' || size === '4' || size === 'cols4') {
    return {
      gridClass: 'md:col-span-12 xl:col-start-5 xl:col-span-4',
      sizes: '(max-width: 1279px) 100vw, 50vw',
    };
  }
  if (size === 'xsmall' || size === 'x-small' || size === '2' || size === 'cols2') {
    return {
      gridClass: 'md:col-span-12 xl:col-start-6 xl:col-span-2',
      sizes: '(max-width: 1279px) 100vw, 33vw',
    };
  }
  return {
    gridClass: 'md:col-span-12 xl:col-start-4 xl:col-span-6',
    sizes: '(max-width: 1279px) 100vw, 67vw',
  };
}

/**
 * Normaliserer telefonnummer til gyldig tel:-lenke uten mellomrom.
 */
export function formatTelHref(phone: string): string {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

/**
 * Validerer en dynamisk URL/lenke fra CMS slik at kun trygge protokoller
 * (https:, http:, mailto:, tel:) eller relative stier (/..., #...) slippes gjennom.
 */
export function sanitizeHref(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
