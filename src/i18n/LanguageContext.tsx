'use client';

import React, { createContext, useContext, useCallback, useMemo, ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  translations,
  statusTranslations,
  tagTranslations,
  Locale,
  TranslationKeys,
} from './translations';
import { getHtmlLang, localizePath, switchLocalePath } from './routing';

interface LanguageContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  localePath: (path: string) => string;
  t: (key: TranslationKeys) => string;
  translateStatus: (status?: string | null) => string;
  translateTag: (tag: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export { getHtmlLang };

export function LanguageProvider({
  children,
  initialLocale = 'no',
  customTagTranslations,
}: {
  children: ReactNode;
  initialLocale?: Locale;
  customTagTranslations?: { no?: string; en?: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname() || '/';

  // URL-ruten ([lang]) er alltid sannhetskilden for aktivt språk (0 hydration-mismatch)
  const locale: Locale = initialLocale;

  const mergedTagMap = useMemo(() => {
    const map = new Map<string, { no: string; en: string }>();

    // 1. Innebygde standardoversettelser
    Object.entries(tagTranslations).forEach(([k, v]) => {
      map.set(k.toLowerCase(), v);
    });

    // 2. Egendefinerte oversettelser fra Sanity Site Settings
    if (Array.isArray(customTagTranslations)) {
      customTagTranslations.forEach((item) => {
        if (item?.no && item?.en) {
          map.set(item.no.trim().toLowerCase(), {
            no: item.no.trim(),
            en: item.en.trim(),
          });
        }
      });
    }

    return map;
  }, [customTagTranslations]);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      if (newLocale === locale) return;
      if (typeof document !== 'undefined') {
        document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = getHtmlLang(newLocale);
      }
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const targetUrl = switchLocalePath(pathname, newLocale, search);
      router.push(targetUrl, { scroll: false });
    },
    [locale, pathname, router]
  );

  const localePath = useCallback(
    (path: string) => localizePath(path, locale),
    [locale]
  );

  const t = useCallback(
    (key: TranslationKeys): string => {
      return translations[locale]?.[key] ?? translations.no?.[key] ?? key;
    },
    [locale]
  );

  const translateStatus = useCallback(
    (status?: string | null): string => {
      if (!status) return '';
      if (locale === 'en') {
        return statusTranslations[status]?.en || status;
      }
      return statusTranslations[status]?.no || status;
    },
    [locale]
  );

  const translateTag = useCallback(
    (tag: string): string => {
      if (!tag) return '';
      const cleanTag = tag.trim();
      const lower = cleanTag.toLowerCase();

      const match = mergedTagMap.get(lower);
      if (match) {
        return locale === 'en' ? match.en : match.no;
      }

      for (const val of mergedTagMap.values()) {
        if (val.en.toLowerCase() === lower) {
          return locale === 'en' ? val.en : val.no;
        }
      }

      return cleanTag;
    },
    [locale, mergedTagMap]
  );

  const value = useMemo(
    () => ({ locale, setLocale, localePath, t, translateStatus, translateTag }),
    [locale, setLocale, localePath, t, translateStatus, translateTag]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
