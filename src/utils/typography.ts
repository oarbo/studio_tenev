import React from 'react';
import type { PortableTextBlock } from '@portabletext/types';
import Hypher from 'hypher';
import nbNoPatterns from 'hyphenation.nb-no';
import enGbPatterns from 'hyphenation.en-gb';
import { toBritishEnglish } from './britishEnglish';

const nbHyphenator = new Hypher(nbNoPatterns);
const enHyphenator = new Hypher(enGbPatterns);

const HYPHEN_WORD_REGEX = /(?<![\p{L}\p{N}@./:\-\u00AD])[\p{Ll}]{6,}(?![\p{L}\p{N}@./:\-\u00AD])/gu;

/**
 * Setter inn myke bindestreker (\u00AD) med ekte norsk bokmål (nb-no) eller
 * britisk engelsk (en-gb) ordbok. Strengt minimum: 6 tegn i ordet, minst 3 før
 * og minst 3 etter bindestrek – fungerer likt i Safari, Chrome og Firefox.
 */
function applyStrictHyphenation(text: string, lang?: string): string {
  if (!text || text.length < 6) return text;
  const isEnglish = Boolean(
    lang && (lang === 'en' || lang.startsWith('en-') || lang.startsWith('en_'))
  );
  const hyphenator = isEnglish ? enHyphenator : nbHyphenator;

  return text.replace(HYPHEN_WORD_REGEX, (word) => {
    const parts = hyphenator.hyphenate(word);
    if (parts.length <= 1) return word;

    let result = '';
    let plainLength = 0;
    const totalLength = word.length;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const remainingLength = totalLength - plainLength;
      if (i > 0 && plainLength >= 3 && remainingLength >= 3) {
        result += '\u00AD';
      }
      result += part;
      plainLength += part.length;
    }

    return result;
  });
}

const TYPOGRAPHY_TOKEN_REGEX = /(\p{Lu}{2,}|(?<![\p{L}\p{N}])\p{L}*\p{Lu}[\p{L}\p{N}’']{3,})/gu;
const CAPS_TOKEN_REGEX = /^\p{Lu}{2,}$/u;
const CAPITALIZED_WORD_REGEX = /^\p{L}*\p{Lu}[\p{L}\p{N}’']{3,}$/u;
const TRAILING_WORD_REGEX = /^(.*[\s\u00A0])([\p{L}\p{N}’']{4,})([^\p{L}\p{N}]*)$/u;

interface TypographySegment {
  text: string;
  mark: 'caps' | 'noHyphens' | null;
}

function splitTypographySegments(text: string, protectLastWord: boolean): TypographySegment[] {
  const rawParts = text.split(TYPOGRAPHY_TOKEN_REGEX).filter(Boolean);
  const segments: TypographySegment[] = rawParts.map((part) => {
    if (CAPS_TOKEN_REGEX.test(part)) {
      return { text: part, mark: 'caps' };
    }
    if (CAPITALIZED_WORD_REGEX.test(part)) {
      return { text: part, mark: 'noHyphens' };
    }
    return { text: part, mark: null };
  });

  // Beskytt alltid det siste ordet i et avsnitt mot orddeling (Safari ignorerer hyphenate-limit-last)
  if (protectLastWord && segments.length > 0) {
    const lastIdx = segments.length - 1;
    const lastSeg = segments[lastIdx];
    if (lastSeg.mark === null) {
      const match = lastSeg.text.match(TRAILING_WORD_REGEX);
      if (match) {
        const [, before, word, trailing] = match;
        const replacement: TypographySegment[] = [];
        if (before) replacement.push({ text: before, mark: null });
        replacement.push({ text: word, mark: 'noHyphens' });
        if (trailing) replacement.push({ text: trailing, mark: null });
        segments.splice(lastIdx, 1, ...replacement);
      }
    }
  }

  return segments;
}

/**
 * Standardkomponenter for PortableText for å støtte typografisk formatering:
 * - 20 unit tracking (0.02em) + ingen orddeling på 2+ CAPS (f.eks. PLATÅ, GDPR, MNAL)
 * - Ingen automatisk orddeling på ord med stor forbokstav, egennavn og siste ord i avsnitt
 */
export const portableTextComponents = {
  marks: {
    caps: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('span', { className: 'tracking-[0.02em] no-hyphens' }, children),
    noHyphens: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('span', { className: 'no-hyphens' }, children),
  },
};

/**
 * Konverterer rette anførselstegn («dumb quotes») og rette apostrofer til
 * typografiske anførselstegn (‘…’, “…”) og ekte apostrofer (’):
 * - it's, don't, user's -> it’s, don’t, user’s
 * - '90s -> ’90s
 * - 'sitat' -> ‘sitat’
 * - "sitat" -> “sitat”
 */
export function applySmartQuotes(text: string): string {
  if (!text || typeof text !== 'string') return text;

  return (
    text
      // 1. Årstallsforkortelser (f.eks. '90s, '24 -> ’90s, ’24)
      .replace(/(^|[\s(\[{])'(?=\d{2}s?\b)/g, '$1’')
      // 2. Sammentrekninger og eieform inne i ord (f.eks. it's, don't, user's, O'Connor -> it’s, don’t, user’s, O’Connor)
      .replace(/(\b[a-zA-ZæøåÆØÅ0-9]+)'([a-zA-ZæøåÆØÅ]+)/g, '$1’$2')
      // 3. Eieform i flertall eller navn som slutter på apostrof (f.eks. architects', James' -> architects’, James’)
      .replace(/([a-zA-ZæøåÆØÅ0-9]+)'(?![\w])/g, '$1’')
      // 4. Åpnende enkelt anførselstegn ‘ (foran ord/tegn)
      .replace(/(^|[\s(\[{<—–])'(?=\S)/g, '$1‘')
      // 5. Lukkende enkelt anførselstegn / apostrof ’
      .replace(/'/g, '’')
      // 6. Åpnende dobbelt anførselstegn “
      .replace(/(^|[\s(\[{<—–])"(?=\S)/g, '$1“')
      // 7. Lukkende dobbelt anførselstegn ”
      .replace(/"/g, '”')
  );
}

/**
 * Setter inn harde mellomrom (\u00A0) og typografiske anførselstegn/apostrofer
 * der god typografi krever det.
 * Hvis lang er 'en' eller 'en-GB', sikres britisk-engelsk staving automatisk.
 */
export function formatTypography(text: string, lang?: string): string {
  if (!text || typeof text !== 'string') return text;

  let source = text;
  if (lang && (lang === 'en' || lang.startsWith('en-') || lang.startsWith('en_'))) {
    source = toBritishEnglish(source);
  }

  const formatted = applySmartQuotes(source);

  return (
    formatted
      // 0. Eksplisitt hardt mellomrom (non-breaking space) satt av redaktør
      // Støtter tilde (~) mellom ord (typografisk standard, f.eks. "Studio~Tenev" -> "Studio\u00A0Tenev")
      // og "&nbsp;"
      .replace(/(?<=[^\s~])(?:~|\s+~\s+)(?=[^\s~])/g, '\u00A0')
      .replace(/&nbsp;/gi, '\u00A0')
      // 1. Tusenskillere i tall (f.eks. "1 650" -> "1\u00A0650")
      .replace(/(\b\d{1,3}) +(?=\d{3}\b)/g, '$1\u00A0')
      // 2. Tall etterfulgt av måleenhet, prosent eller valuta (f.eks. "1650 m²", "100 kvm", "50 %")
      .replace(
        /(\d) +(m²|m2|m³|m3|kvm|sqm|sq +ft|sqft|cm|mm|km|m|ha|daa|%|‰|kr\.?|NOK|MNOK|EUR|USD|etg\.?|etasjer?|stk\.?)(?![a-zæøåA-ZÆØÅ])/gi,
        (_, num: string, unit: string) => `${num}\u00A0${unit.replace(/ +/g, '\u00A0')}`
      )
      // 3. Datoer og ordenstall (f.eks. "1. november", "2. etasje", "1. premie")
      .replace(
        /(\b\d{1,2}\.) +(januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember|jan\.?|feb\.?|mar\.?|apr\.?|jun\.?|jul\.?|aug\.?|sep\.?|okt\.?|nov\.?|des\.?|etasje|etg\.?|kvartal|plass|premie)\b/gi,
        '$1\u00A0$2'
      )
      // 4. Forkortelser som aldri skal stå igjen alene på slutten av en linje (f.eks. "ca. 200", "nr. 4", "f.eks. ")
      .replace(/\b(f\.?\s*eks|bl\.?\s*a|ca|nr|kl|jf|dvs|kap|fig)\. +(?=\S)/gi, (match) =>
        match.replace(/\s+/g, '\u00A0')
      )
      // 5. Egennavn/gatenavn med stor forbokstav etterfulgt av husnummer/prosjektnummer (1–3 sifre, f.eks. "Fløenbakken 27", "Geilohovda 1")
      .replace(/(\b[A-ZÆØÅ][a-zæøå]{2,}) +(\d{1,3}[A-Za-z]?\b)/g, '$1\u00A0$2')
      // 6. Tankestrek (–) skal aldri brytes til starten av ny linje; lås mellomrommet foran tankestreken
      .replace(/ +([–—]) +/g, '\u00A0$1 ')
      // 7. Korte ord (1–2 bokstaver, f.eks. "og", "i", "på", "av", "til", "om", "en", "et") bindes til neste ord
      // med hardt mellomrom (\u00A0) slik at de aldri blir stående alene på slutten av en linje,
      // men trekkes ned til neste linje dersom det brytes
      .replace(/(?<=(?:^|[\s\u00A0(\[{]))([a-zæøåA-ZÆØÅ]{1,2})\s+(?=\S)/g, '$1\u00A0')
  );
}

/**
 * Rendrer formatert typografi som React-noder med:
 * - 20 unit tracking (0.02em) og ingen orddeling på 2+ CAPS (PLATÅ, GDPR, MNAL)
 * - Ingen automatisk orddeling på ord med stor forbokstav, egennavn og siste ord i avsnitt
 */
export function renderTypography(text?: string | null, lang?: string): React.ReactNode {
  if (!text || typeof text !== 'string') return null;

  const formatted = formatTypography(text, lang);
  const segments = splitTypographySegments(formatted, true);
  if (segments.length === 1 && segments[0].mark === null) {
    return applyStrictHyphenation(formatted, lang);
  }

  return segments.map((seg, i) => {
    if (seg.mark === 'caps') {
      return React.createElement(
        'span',
        { key: i, className: 'tracking-[0.02em] no-hyphens' },
        seg.text
      );
    }
    if (seg.mark === 'noHyphens') {
      return React.createElement('span', { key: i, className: 'no-hyphens' }, seg.text);
    }
    return applyStrictHyphenation(seg.text, lang);
  });
}

/**
 * Formaterer alle tekst-spans inne i Sanity PortableText-blokker med harde mellomrom,
 * 20 unit tracking (0.02em) på 2+ CAPS og orddelingsvern på egennavn, stor forbokstav og siste ord.
 */
export function formatPortableText<T extends PortableTextBlock>(blocks?: T[], lang?: string): T[] | undefined {
  if (!Array.isArray(blocks)) return blocks;

  return blocks.map((block) => {
    if (block?._type !== 'block' || !Array.isArray(block.children)) {
      return block;
    }

    let lastTextChildIdx = -1;
    block.children.forEach((child, idx) => {
      if (typeof child?.text === 'string' && child.text.trim().length > 0) {
        lastTextChildIdx = idx;
      }
    });

    const newChildren: typeof block.children = [];

    block.children.forEach((child, childIdx) => {
      if (typeof child?.text === 'string') {
        const formatted = formatTypography(child.text, lang);
        const segments = splitTypographySegments(formatted, childIdx === lastTextChildIdx);

        if (segments.length > 1 || (segments.length === 1 && segments[0].mark !== null)) {
          segments.forEach((seg, partIdx) => {
            if (!seg.text) return;
            const baseMarks = child.marks || [];
            const marks = seg.mark ? [...baseMarks, seg.mark] : baseMarks;
            newChildren.push({
              ...child,
              _key: `${child._key || childIdx}-${partIdx}`,
              text: seg.mark === null ? applyStrictHyphenation(seg.text, lang) : seg.text,
              marks,
            });
          });
          return;
        }

        newChildren.push({
          ...child,
          text: applyStrictHyphenation(formatted, lang),
        });
        return;
      }

      newChildren.push(child);
    });

    return {
      ...block,
      children: newChildren,
    };
  });
}

/**
 * Formaterer årstallsintervall etter norske typografiske regler:
 * - Samme århundre: forkortes til to sifre, f.eks. «2024–25», «1994–98»
 * - Ulike århundrer/tusenår: skrives fullt ut, f.eks. «1992–2025»
 * - Samme år: returnerer enkelt årstall, f.eks. «2024»
 * - Kun ett årstall: returnerer kun årstallet uten bindestrek, f.eks. «2026»
 * - Tomt: returnerer tom streng «»
 */
export function formatYearRange(
  start?: number | string | null,
  end?: number | string | null,
  fallbackSingle?: number | string | null
): string {
  const sStr = start ? start.toString().trim() : '';
  const eStr = end ? end.toString().trim() : '';

  if (sStr && eStr) {
    if (sStr === eStr) {
      return sStr;
    }
    // Sjekk om begge er 4-sifrede årstall innenfor samme århundre (f.eks. "2024" og "2025")
    if (sStr.length === 4 && eStr.length === 4) {
      if (sStr.slice(0, 2) === eStr.slice(0, 2)) {
        return `${sStr}–${eStr.slice(-2)}`;
      }
      return `${sStr}–${eStr}`;
    }
    return `${sStr}–${eStr}`;
  }

  if (sStr) return sStr;
  if (eStr) return eStr;
  if (fallbackSingle) return fallbackSingle.toString().trim();
  return '';
}
