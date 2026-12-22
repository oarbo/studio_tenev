'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';

export default function NotFoundContent() {
  const { locale, localePath } = useLanguage();
  const isEn = locale === 'en';

  return (
    <div className="w-full px-side-padding pt-content-top mb-mobile-module-gap md:landscape:mb-42 xl:mb-42">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1">
        <div className="md:col-span-12 xl:col-start-3 xl:col-span-8">
          <div className="text-measure flex flex-col text-black text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
            <h1 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
              {isEn ? 'Page not found' : 'Siden ble ikke funnet'}
            </h1>
            <p className="mb-6">
              {isEn
                ? 'The page you are looking for may have been moved or does not exist.'
                : 'Siden du leter etter kan ha blitt flyttet eller finnes ikke.'}
            </p>
            <div>
              <Link
                href={localePath('/work')}
                className="underline underline-offset-4 decoration-1 hover:opacity-70 transition-opacity"
              >
                {isEn ? 'View all projects' : 'Se alle prosjekter'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
