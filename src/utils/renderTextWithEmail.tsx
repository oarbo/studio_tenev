import React from 'react';

const EMAIL_SPLIT_REGEX = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

/**
 * Gjør e-postadresser i ren tekst om til klikkbare mailto-lenker.
 */
export function renderTextWithEmail(text: string): React.ReactNode {
  const parts = text.split(EMAIL_SPLIT_REGEX);
  return parts.map((part, i) => {
    if (part.includes('@')) {
      return (
        <a
          key={i}
          href={`mailto:${part}`}
          className="underline underline-offset-4 hover:opacity-70 transition-opacity whitespace-nowrap"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}
