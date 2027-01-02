'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  StringInputProps,
  TextInputProps,
  ArrayOfObjectsInputProps,
  FieldProps,
  Path,
  set,
  unset,
  useFormValue,
} from 'sanity';
import { TextInput, TextArea, Button, Flex, Stack, Text } from '@sanity/ui';
import { statusTranslations } from '@/i18n/translations';
import { extractPlainTextFromBlocks } from '@/utils/format';

// Innebygd oversettelses-ikon
const TranslateIcon = () => (
  <svg
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m5 8 6 6" />
    <path d="m4 14 6-6 2-3" />
    <path d="M2 5h12" />
    <path d="M7 2h1" />
    <path d="m22 22-5-10-5 10" />
    <path d="M14 18h6" />
  </svg>
);

function extractSourceText(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) {
    return extractPlainTextFromBlocks(val, '\n\n').trim();
  }
  return '';
}

function createBlockKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function useSanityTranslation(
  path: Path,
  onTranslated: (translatedText: string, sourceValue: unknown) => void
) {
  const [isTranslating, setIsTranslating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = useCallback((message: string, durationMs = 3000) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setFeedback(message);
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const currentFieldName = String(path[path.length - 1]);
  const isEn = currentFieldName.endsWith('En');
  const baseName = isEn
    ? currentFieldName.slice(0, -2)
    : currentFieldName.endsWith('No')
      ? currentFieldName.slice(0, -2)
      : currentFieldName;

  const fromLang = isEn ? 'no' : 'en';
  const toLang = isEn ? 'en-GB' : 'no';
  const buttonLabel = isEn ? 'Oversett fra norsk' : 'Oversett fra engelsk';
  const emptyFeedback = isEn
    ? 'Fyll ut det norske feltet først'
    : 'Fyll ut det engelske feltet først';

  const parentPath = path.slice(0, -1);
  const primarySourceValue = useFormValue(parentPath.concat(isEn ? baseName : `${baseName}En`));
  const noSuffixSourceValue = useFormValue(parentPath.concat(`${baseName}No`));
  const sourceValue = isEn
    ? (extractSourceText(noSuffixSourceValue) ? noSuffixSourceValue : primarySourceValue)
    : primarySourceValue;

  const handleTranslate = useCallback(async () => {
    const textToTranslate = extractSourceText(sourceValue);

    if (!textToTranslate) {
      showFeedback(emptyFeedback, 3000);
      return;
    }

    setIsTranslating(true);
    setFeedback(null);
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }

    const controller = new AbortController();
    const requestTimeout = setTimeout(() => controller.abort(), 20_000);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToTranslate, from: fromLang, to: toLang }),
        signal: controller.signal,
      });

      const data: { translatedText?: string; error?: string } = await res
        .json()
        .catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `Kunne ikke oversette (${res.status})`);
      }

      if (data.translatedText && data.translatedText.trim()) {
        onTranslated(data.translatedText, sourceValue);
        showFeedback('Oversatt!', 2000);
      } else {
        showFeedback('Ingen oversettelse mottatt', 3000);
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      const msg = isTimeout
        ? 'Oversettelsen tok for lang tid – prøv igjen'
        : err instanceof Error && err.message
          ? err.message
          : 'Feil under oversettelse';
      showFeedback(msg, 4000);
    } finally {
      clearTimeout(requestTimeout);
      setIsTranslating(false);
    }
  }, [sourceValue, onTranslated, fromLang, toLang, emptyFeedback, showFeedback]);

  return { isEn, isTranslating, feedback, buttonLabel, handleTranslate };
}

function TranslateToolbar({
  isEn,
  isTranslating,
  feedback,
  buttonLabel,
  readOnly,
  onTranslate,
}: {
  isEn: boolean;
  isTranslating: boolean;
  feedback: string | null;
  buttonLabel: string;
  readOnly?: boolean;
  onTranslate: () => void;
}) {
  return (
    <Flex justify="flex-end" align="center" gap={2} style={{ minHeight: '26px' }}>
      {feedback && (
        <Text
          size={1}
          style={{
            color: feedback === 'Oversatt!' ? '#16a34a' : '#d97706',
            fontSize: '11px',
          }}
        >
          {feedback}
        </Text>
      )}
      <Button
        type="button"
        text={buttonLabel}
        icon={TranslateIcon}
        mode="ghost"
        tone="primary"
        fontSize={1}
        padding={2}
        onClick={onTranslate}
        loading={isTranslating}
        disabled={readOnly || isTranslating}
        title={
          isEn
            ? 'Hent og oversett fra det norske feltet'
            : 'Hent og oversett fra det engelske feltet'
        }
      />
    </Flex>
  );
}

export function BilingualField(props: FieldProps) {
  const { children, validation } = props;

  return (
    <Stack space={2}>
      {children}
      {validation && validation.length > 0 && (
        <Stack space={1}>
          {validation.map((item, idx) => (
            <Text
              key={idx}
              size={1}
              style={{
                color:
                  item.level === 'error'
                    ? '#dc2626'
                    : item.level === 'warning'
                    ? '#d97706'
                    : '#2563eb',
              }}
            >
              {item.message}
            </Text>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

export function TranslateStringInput(props: StringInputProps) {
  const { value, onChange, schemaType, readOnly, path } = props;

  const handleTranslated = useCallback(
    (translatedText: string) => {
      onChange(set(translatedText));
    },
    [onChange]
  );

  const { isEn, isTranslating, feedback, buttonLabel, handleTranslate } =
    useSanityTranslation(path, handleTranslated);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.currentTarget.value;
      onChange(nextValue ? set(nextValue) : unset());
    },
    [onChange]
  );

  return (
    <Stack space={2}>
      <TranslateToolbar
        isEn={isEn}
        isTranslating={isTranslating}
        feedback={feedback}
        buttonLabel={buttonLabel}
        readOnly={readOnly}
        onTranslate={handleTranslate}
      />
      <TextInput
        value={value || ''}
        onChange={handleChange}
        readOnly={readOnly}
        placeholder={schemaType.placeholder || (isEn ? 'Engelsk tekst...' : 'Norsk tekst...')}
      />
    </Stack>
  );
}

export function TranslateTextInput(props: TextInputProps) {
  const { value, onChange, schemaType, readOnly, path } = props;

  const handleTranslated = useCallback(
    (translatedText: string) => {
      onChange(set(translatedText));
    },
    [onChange]
  );

  const { isEn, isTranslating, feedback, buttonLabel, handleTranslate } =
    useSanityTranslation(path, handleTranslated);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const nextValue = e.currentTarget.value;
      onChange(nextValue ? set(nextValue) : unset());
    },
    [onChange]
  );

  const rows =
    'rows' in schemaType && typeof schemaType.rows === 'number' ? schemaType.rows : 3;

  return (
    <Stack space={2}>
      <TranslateToolbar
        isEn={isEn}
        isTranslating={isTranslating}
        feedback={feedback}
        buttonLabel={buttonLabel}
        readOnly={readOnly}
        onTranslate={handleTranslate}
      />
      <TextArea
        value={value || ''}
        onChange={handleChange}
        readOnly={readOnly}
        rows={rows}
        placeholder={schemaType.placeholder || (isEn ? 'Engelsk tekst...' : 'Norsk tekst...')}
      />
    </Stack>
  );
}

export function TranslateBlockInput(props: ArrayOfObjectsInputProps) {
  const { onChange, readOnly, path, renderDefault } = props;

  const handleTranslated = useCallback(
    (translatedText: string, sourceValue: unknown) => {
      const paragraphs = translatedText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      const baseBlocks = Array.isArray(sourceValue)
        ? (sourceValue as Array<{ style?: string; listItem?: string; level?: number }>)
        : [];

      const nextBlocks = paragraphs.map((para, idx) => {
        const baseBlock = baseBlocks[idx];
        return {
          _type: 'block',
          _key: createBlockKey(),
          style: baseBlock?.style || 'normal',
          ...(baseBlock?.listItem ? { listItem: baseBlock.listItem } : {}),
          ...(typeof baseBlock?.level === 'number' ? { level: baseBlock.level } : {}),
          markDefs: [],
          children: [
            {
              _type: 'span',
              _key: createBlockKey(),
              text: para,
              marks: [],
            },
          ],
        };
      });

      if (nextBlocks.length > 0) {
        onChange(set(nextBlocks));
      }
    },
    [onChange]
  );

  const { isEn, isTranslating, feedback, buttonLabel, handleTranslate } =
    useSanityTranslation(path, handleTranslated);

  return (
    <Stack space={2}>
      <TranslateToolbar
        isEn={isEn}
        isTranslating={isTranslating}
        feedback={feedback}
        buttonLabel={buttonLabel}
        readOnly={readOnly}
        onTranslate={handleTranslate}
      />
      <div data-st-lang={isEn ? 'en' : 'no'}>{renderDefault(props)}</div>
    </Stack>
  );
}

// -------------------------------------------------------------
// STATUS TRANSLATIONS (synkronisert med src/i18n/translations.ts)
// -------------------------------------------------------------
export function StatusEnInput(props: StringInputProps) {
  const { value, onChange, readOnly } = props;
  const norwegianStatus = useFormValue(['status']) as string | undefined;
  const defaultEn = norwegianStatus ? statusTranslations[norwegianStatus]?.en : undefined;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.currentTarget.value;
      onChange(nextValue ? set(nextValue) : unset());
    },
    [onChange]
  );

  const handleAutoFill = useCallback(() => {
    if (defaultEn) {
      onChange(set(defaultEn));
    }
  }, [defaultEn, onChange]);

  return (
    <Stack space={2}>
      {defaultEn && value !== defaultEn && !readOnly && (
        <Flex justify="flex-end">
          <Button
            type="button"
            text={`Sett til "${defaultEn}"`}
            mode="ghost"
            tone="primary"
            fontSize={1}
            padding={2}
            onClick={handleAutoFill}
            disabled={readOnly}
          />
        </Flex>
      )}
      <TextInput
        value={value || ''}
        onChange={handleChange}
        readOnly={readOnly}
        placeholder={defaultEn ? `Standard: ${defaultEn}` : 'Engelsk status...'}
      />
    </Stack>
  );
}
