'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';
import FooterBackToTop from './FooterBackToTop';
import LanguageSwitcher from './LanguageSwitcher';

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
  const { t } = useLanguage();

  return (
    <footer className="w-full px-side-padding pt-fm-1 pb-fm-1 text-black bg-white mt-auto">
      {/* =========================================================
          MOBILVISNING (< md): 2 kolonner med minimalistisk rytme
          ========================================================= */}
      <div className="md:hidden grid grid-cols-2 gap-x-4 text-[calc(0.8125rem+1px)] sm:text-[calc(0.875rem+1px)] leading-(--line-height)">
        {/* Kolonne 1 */}
        <div className="flex flex-col">
          {/* Første linje: Back to top */}
          <div>
            <FooterBackToTop />
          </div>

          {/* 1 blanklinje */}
          <div className="h-[var(--fm)]" aria-hidden="true" />

          {/* Imprint & Privacy policy, Instagram, Spotify, LinkedIn */}
          <ul className="flex flex-col gap-0">
            <li>
              <Link href="/imprint-and-privacy-policy" prefetch={true} className="hover:opacity-70 transition-opacity">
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
                href="https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
              >
                Spotify
              </a>
            </li>
            <li>
              <a
                href="https://no.linkedin.com/company/studio-tenev"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
              >
                LinkedIn
              </a>
            </li>
          </ul>
        </div>

        {/* Kolonne 2: Starter på linje 3 (flukter med Imprint & Privacy policy) */}
        <div className="flex flex-col">
          {/* 2 blanklinjer */}
          <div className="h-[var(--fm-2)]" aria-hidden="true" />

          {/* E-post & Telefon */}
          <ul className="flex flex-col gap-0">
            <li>
              <a href={`mailto:${contactEmail}`} className="hover:opacity-70 transition-opacity whitespace-nowrap">
                {contactEmail}
              </a>
            </li>
            <li>
              <a href={phoneHref} className="hover:opacity-70 transition-opacity whitespace-nowrap tabular-nums">
                {phone}
              </a>
            </li>
          </ul>

          {/* 2x blanklinje */}
          <div className="h-[var(--fm-2)]" aria-hidden="true" />

          {/* Copyright info */}
          <div className="whitespace-nowrap">
            &copy; {studioName} {currentYear}
          </div>
        </div>
      </div>

      {/* =========================================================
          TABLETVISNING (md til < xl):
          Viser samme informasjon som mobilversjonen + språkvalg.
          Back to top ligger over lenkekolonnen (som på mobil) slik at
          lenkekolonnen flukter med venstremargen og brødteksten.
          ========================================================= */}
      <div className="hidden md:grid xl:hidden grid-cols-12 gap-x-fm-1 gap-y-[var(--fm)] text-[0.875rem] leading-(--line-height) [&_li]:hyphens-none!">
        {/* Rad 1: Back to top over lenkekolonnen (flukter med venstremargen) */}
        <div className="col-start-1 col-span-12">
          <FooterBackToTop />
        </div>

        {/* Rad 2, Col 1: Lenker (helt til venstremargen, samme venstrelinje som brødteksten) */}
        <div className="col-start-1 col-span-5">
          <ul className="flex flex-col gap-0">
            <li>
              <Link href="/imprint-and-privacy-policy" prefetch={true} className="hover:opacity-70 transition-opacity">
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
                href="https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
              >
                Spotify
              </a>
            </li>
            <li>
              <a
                href="https://no.linkedin.com/company/studio-tenev"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
              >
                LinkedIn
              </a>
            </li>
          </ul>
        </div>

        {/* Rad 2, Col 2: Kontakt & Copyright */}
        <div className="col-start-6 col-span-4">
          <ul className="flex flex-col gap-0">
            <li>
              <a href={`mailto:${contactEmail}`} className="hover:opacity-70 transition-opacity whitespace-nowrap">
                {contactEmail}
              </a>
            </li>
            <li>
              <a href={phoneHref} className="hover:opacity-70 transition-opacity whitespace-nowrap tabular-nums">
                {phone}
              </a>
            </li>
            <li className="mt-[1.4em] whitespace-nowrap">
              &copy; {studioName} {currentYear}
            </li>
          </ul>
        </div>

        {/* Rad 2, Col 3: Språkvalg (høyrejustert til høyremargen på tablet) */}
        <div className="col-start-10 col-span-3 flex flex-col items-end">
          <LanguageSwitcher />
        </div>
      </div>

      {/* =========================================================
          DESKTOPVISNING (>= xl):
          Back to top i venstremargen, mens øvrige kolonner følger den
          midtstilte brødtekstkolonnen (col-start-3 col-span-8 + 42rem)
          slik at venstrekant på Information alltid flukter med brødteksten.
          ========================================================= */}
      <div className="hidden xl:grid grid-cols-12 gap-x-fm-1 gap-y-8 text-[0.8125rem] leading-(--line-height)">
        {/* Col 1: Back to top (venstremarg, matcher tekststørrelsen i resten av footeren) */}
        <div className="col-start-1 col-span-2">
          <FooterBackToTop />
        </div>

        {/* Col 2–5: Midtstilt kolonne med samme bredde og venstrelinje som body-teksten (.text-measure) */}
        <div className="col-start-3 col-span-8">
          <div className="w-full max-w-[var(--text-width-desktop)] mx-auto grid grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(max-content,1.1fr)_auto] gap-x-4 2xl:gap-x-fm-1 gap-y-8 [&_li]:hyphens-none!">
            {/* Information */}
            <div className="min-w-0">
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">{t('information')}</h2>
              <ul className="flex flex-col gap-0">
                <li>
                  <Link href="/imprint-and-privacy-policy" prefetch={true} className="hover:opacity-70 transition-opacity">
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
                    href="https://open.spotify.com/playlist/4DvLThK3OudzHCbdONydOL?si=241c0cf23b3b4437"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:opacity-70 transition-opacity"
                  >
                    Spotify
                  </a>
                </li>
                <li>
                  <a
                    href="https://no.linkedin.com/company/studio-tenev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:opacity-70 transition-opacity"
                  >
                    LinkedIn
                  </a>
                </li>
              </ul>
            </div>

            {/* Address */}
            <div className="min-w-0">
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">{t('address')}</h2>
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
              <h2 className="mb-[0.7em] font-normal text-[1em] leading-(--line-height)">{t('contact')}</h2>
              <ul className="flex flex-col gap-0">
                <li className="whitespace-nowrap">
                  <a href={`mailto:${contactEmail}`} className="hover:opacity-70 transition-opacity whitespace-nowrap">
                    {contactEmail}
                  </a>
                </li>
                <li className="whitespace-nowrap">
                  <a href={phoneHref} className="hover:opacity-70 transition-opacity whitespace-nowrap tabular-nums">
                    {phone}
                  </a>
                </li>
                <li className="mt-[1.4em] whitespace-nowrap">
                  &copy; {studioName} {currentYear}
                </li>
              </ul>
            </div>

            {/* Language & Logo */}
            <div className="flex flex-col items-start">
              <div className="mb-[0.7em] select-none invisible" aria-hidden="true">
                &nbsp;
              </div>
              <LanguageSwitcher />
              <div className="mt-[0.55em] ml-0">
                <img
                  src="/nal_liggende_rgb_pos.png"
                  alt="NAL Logo"
                  width={160}
                  height={43}
                  loading="lazy"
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
