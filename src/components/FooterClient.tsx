'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';
import FooterBackToTop from './FooterBackToTop';
import LanguageSwitcher from './LanguageSwitcher';

const SPOTIFY_URL =
  'https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437';
const LINKEDIN_URL = 'https://no.linkedin.com/company/studio-tenev';

interface FooterClientProps {
  instagram?: string;
  studioName?: string;
  address?: string;
  contactEmail?: string;
  phone?: string;
  phoneHref?: string;
  currentYear: number;
}

export default function FooterClient({
  instagram,
  studioName = 'Studio Tenev',
  address,
  contactEmail = 'hello@studiotenev.com',
  phone = '+47 950 40 910',
  phoneHref = 'tel:+4795040910',
  currentYear,
}: FooterClientProps) {
  const { localePath, t } = useLanguage();

  const renderInfoLinks = () => (
    <ul className="flex flex-col gap-0">
      <li>
        <Link
          href={localePath('/imprint-and-privacy-policy')}
          prefetch={true}
          className="hover:opacity-70 transition-opacity"
        >
          {t('privacyPolicy')}
        </Link>
      </li>
      {instagram && (
        <li>
          <a
            href={instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-70 transition-opacity"
          >
            Instagram
          </a>
        </li>
      )}
      <li>
        <a
          href={SPOTIFY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-70 transition-opacity"
        >
          Spotify
        </a>
      </li>
      <li>
        <a
          href={LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-70 transition-opacity"
        >
          LinkedIn
        </a>
      </li>
    </ul>
  );

  const renderContactLinks = (includeCopyright = true) => (
    <ul className="flex flex-col gap-0">
      <li className="whitespace-nowrap">
        <a
          href={`mailto:${contactEmail}`}
          className="hover:opacity-70 transition-opacity whitespace-nowrap"
        >
          {contactEmail}
        </a>
      </li>
      <li className="whitespace-nowrap">
        <a
          href={phoneHref}
          className="hover:opacity-70 transition-opacity whitespace-nowrap tabular-nums"
        >
          {phone}
        </a>
      </li>
      {includeCopyright && (
        <li className="mt-[1.4em] whitespace-nowrap">
          &copy; {studioName} {currentYear}
        </li>
      )}
    </ul>
  );

  return (
    <footer className="w-full px-side-padding pt-fm-1 pb-fm-1 text-black bg-white mt-auto">
      {/* =========================================================
          MOBILVISNING (< md): 2 kolonner med minimalistisk rytme
          ========================================================= */}
      <div className="md:hidden grid grid-cols-2 gap-x-4 text-[calc(0.8125rem+1px)] sm:text-[calc(0.875rem+1px)] leading-(--line-height)">
        {/* Kolonne 1 */}
        <div className="flex flex-col">
          <div>
            <FooterBackToTop />
          </div>
          <div className="h-[var(--fm)]" aria-hidden="true" />
          {renderInfoLinks()}
          <div className="mt-[var(--fm)]">
            <LanguageSwitcher />
          </div>
        </div>

        {/* Kolonne 2: Starter på linje 3 (flukter med Imprint & Privacy policy) */}
        <div className="flex flex-col">
          <div className="h-[var(--fm-2)]" aria-hidden="true" />
          {renderContactLinks(false)}
          <div className="h-[var(--fm-2)]" aria-hidden="true" />
          <div className="whitespace-nowrap">
            &copy; {studioName} {currentYear}
          </div>
        </div>
      </div>

      {/* =========================================================
          TABLETVISNING (md til < xl)
          ========================================================= */}
      <div className="hidden md:grid xl:hidden grid-cols-12 gap-x-fm-1 gap-y-[var(--fm)] text-[0.875rem] leading-(--line-height) [&_li]:hyphens-none!">
        <div className="col-start-1 col-span-12">
          <FooterBackToTop />
        </div>

        <div className="col-start-1 col-span-5">{renderInfoLinks()}</div>

        <div className="col-start-6 col-span-4">{renderContactLinks(true)}</div>

        <div className="col-start-10 col-span-3 flex flex-col items-end">
          <LanguageSwitcher />
        </div>
      </div>

      {/* =========================================================
          DESKTOPVISNING (>= xl)
          ========================================================= */}
      <div className="hidden xl:grid grid-cols-12 gap-x-fm-1 gap-y-8 text-[0.8125rem] leading-(--line-height)">
        <div className="col-start-1 col-span-2">
          <FooterBackToTop />
        </div>

        <div className="col-start-3 col-span-8">
          <div className="w-full max-w-[var(--text-width-desktop)] mx-auto grid grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(max-content,1.1fr)_auto] gap-x-4 2xl:gap-x-fm-1 gap-y-8 [&_li]:hyphens-none!">
            {/* Information */}
            <div className="min-w-0">
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">
                {t('information')}
              </h2>
              {renderInfoLinks()}
            </div>

            {/* Address */}
            <div className="min-w-0">
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">
                {t('address')}
              </h2>
              <ul className="flex flex-col gap-0">
                <li>{studioName}</li>
                {address ? (
                  <li className="whitespace-pre-wrap">{address}</li>
                ) : (
                  <>
                    <li>Strandgaten 86</li>
                    <li>5004 Bergen</li>
                  </>
                )}
              </ul>
            </div>

            {/* Contact */}
            <div className="min-w-0">
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">
                {t('contact')}
              </h2>
              {renderContactLinks(true)}
            </div>

            {/* Language & Logo */}
            <div className="flex flex-col items-start">
              <div className="mb-[0.7em] select-none invisible" aria-hidden="true">
                &nbsp;
              </div>
              <LanguageSwitcher />
              <div className="mt-[0.55em] ml-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/nal_liggende_rgb_pos.png"
                  alt="Norske arkitekters landsforbund (NAL)"
                  width={160}
                  height={43}
                  loading="lazy"
                  decoding="async"
                  className="w-[7.2em] max-w-none h-auto grayscale contrast-[500%] object-contain block"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
