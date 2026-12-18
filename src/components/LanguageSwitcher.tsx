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
      className={`relative inline-flex items-center rounded-full p-[3px] bg-[#f4f4f5] border border-black/[0.04] select-none font-sans ${className}`}
    >
      {/* Glidende hvit pille-indikator */}
      <div
        aria-hidden="true"
        className={`absolute top-[3px] left-[3px] w-[32px] h-[24px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_1px_rgba(0,0,0,0.06)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none ${
          locale === 'no' ? 'translate-x-0' : 'translate-x-[32px]'
        }`}
      />

      <Link
        href={noHref}
        hrefLang="nb-NO"
        scroll={false}
        onClick={() => handleLocaleClick('no')}
        aria-label="Norsk"
        aria-current={locale === 'no' ? 'page' : undefined}
        className={`relative z-10 flex items-center justify-center w-[32px] h-[24px] text-[12px] leading-none uppercase tracking-[0.02em] transition-colors duration-150 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/20 ${
          locale === 'no'
            ? 'text-neutral-900 font-medium'
            : 'text-neutral-600 hover:text-neutral-900 font-normal'
        }`}
      >
        NO
      </Link>

      <Link
        href={enHref}
        hrefLang="en"
        scroll={false}
        onClick={() => handleLocaleClick('en')}
        aria-label="English"
        aria-current={locale === 'en' ? 'page' : undefined}
        className={`relative z-10 flex items-center justify-center w-[32px] h-[24px] text-[12px] leading-none uppercase tracking-[0.02em] transition-colors duration-150 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/20 ${
          locale === 'en'
            ? 'text-neutral-900 font-medium'
            : 'text-neutral-600 hover:text-neutral-900 font-normal'
        }`}
      >
        EN
      </Link>
    </nav>
  );
}
