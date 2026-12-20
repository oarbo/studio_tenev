'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/i18n/LanguageContext';
import { switchLocalePath } from '@/i18n/routing';
import type { Locale } from '@/i18n/translations';

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale } = useLanguage();
  const pathname = usePathname() || '/';

  const noHref = switchLocalePath(pathname, 'no');
  const enHref = switchLocalePath(pathname, 'en');

  const handleLocaleClick = (target: Locale) => {
    if (typeof document !== 'undefined') {
      document.cookie = `NEXT_LOCALE=${target}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  return (
    <nav
      aria-label={locale === 'en' ? 'Language switcher' : 'Språkvelger'}
      className={`inline-flex items-baseline gap-[0.35em] text-[0.88em] tracking-[0.02em] text-black select-none ${className}`}
    >
      <Link
        href={noHref}
        hrefLang="nb-NO"
        prefetch={false}
        scroll={false}
        onClick={() => handleLocaleClick('no')}
        aria-label="Norsk"
        aria-current={locale === 'no' ? 'page' : undefined}
        className={`cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/30 ${
          locale === 'no'
            ? 'underline underline-offset-[0.22em] decoration-1'
            : 'hover:opacity-70'
        }`}
      >
        NO
      </Link>

      <span aria-hidden="true">/</span>

      <Link
        href={enHref}
        hrefLang="en"
        prefetch={false}
        scroll={false}
        onClick={() => handleLocaleClick('en')}
        aria-label="English"
        aria-current={locale === 'en' ? 'page' : undefined}
        className={`cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/30 ${
          locale === 'en'
            ? 'underline underline-offset-[0.22em] decoration-1'
            : 'hover:opacity-70'
        }`}
      >
        EN
      </Link>
    </nav>
  );
}
