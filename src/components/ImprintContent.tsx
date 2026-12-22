'use client';

import React, { useMemo } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

export interface ProjectCreditItem {
  _id?: string;
  title?: string;
  titleEn?: string;
  slug?: string;
  photographer?: string;
  renderingFirm?: string;
}

export interface ImprintPageData {
  pageTitleNo?: string;
  pageTitleEn?: string;
  privacyHeadingNo?: string;
  privacyHeadingEn?: string;
  privacyIntroNo?: string;
  privacyIntroEn?: string;
  enquiriesHeadingNo?: string;
  enquiriesHeadingEn?: string;
  enquiriesBodyNo?: string;
  enquiriesBodyEn?: string;
  analyticsHeadingNo?: string;
  analyticsHeadingEn?: string;
  analyticsBodyNo?: string;
  analyticsBodyEn?: string;
  copyrightHeadingNo?: string;
  copyrightHeadingEn?: string;
  copyrightBodyNo?: string;
  copyrightBodyEn?: string;
  copyrightNoteNo?: string;
  copyrightNoteEn?: string;
  websiteHeadingNo?: string;
  websiteHeadingEn?: string;
  websiteCreditNo?: string;
  websiteCreditEn?: string;
  imprintHeadingNo?: string;
  imprintHeadingEn?: string;
}

interface ImprintContentProps {
  studioName?: string;
  address?: string;
  orgNumber?: string;
  contactEmail?: string;
  credits?: (ProjectCreditItem | string)[];
  pageData?: ImprintPageData | null;
}

function renderWithEmail(text: string, email: string) {
  const parts = text.split('{{email}}');
  if (parts.length === 1) return text;
  return parts.map((part, idx) => (
    <React.Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && (
        <a
          href={`mailto:${email}`}
          className="underline underline-offset-4 decoration-1 hover:opacity-70 whitespace-nowrap"
        >
          {email}
        </a>
      )}
    </React.Fragment>
  ));
}

export default function ImprintContent({
  studioName = 'Studio Tenev AS',
  address = 'Strandgaten 86, 5004 Bergen',
  orgNumber = '932 534 134 MVA',
  contactEmail = 'hello@studiotenev.com',
  credits = [],
  pageData,
}: ImprintContentProps) {
  const { locale } = useLanguage();
  const isEn = locale === 'en';
  const currentYear = new Date().getFullYear();

  const pick = (noVal: string | undefined, enVal: string | undefined, fallbackNo: string, fallbackEn: string) => {
    if (isEn) return enVal?.trim() || noVal?.trim() || fallbackEn;
    return noVal?.trim() || fallbackNo;
  };

  const pageTitle = pick(pageData?.pageTitleNo, pageData?.pageTitleEn, 'Kolofon og personvern', 'Imprint and Privacy policy');
  const privacyHeading = pick(pageData?.privacyHeadingNo, pageData?.privacyHeadingEn, 'Personvern', 'Privacy policy');
  const privacyIntro = pick(
    pageData?.privacyIntroNo,
    pageData?.privacyIntroEn,
    'Vi verner om ditt personvern i tråd med GDPR og norsk lov. Nettsiden benytter kun nødvendige informasjonskapsler for drift, og vi lagrer ingen personopplysninger uten samtykke.',
    'We protect your privacy in accordance with GDPR and applicable legislation. This website uses only essential cookies for its operation, and no personal information is retained without consent.'
  );
  const enquiriesHeading = pick(pageData?.enquiriesHeadingNo, pageData?.enquiriesHeadingEn, 'Henvendelser', 'Enquiries');
  const enquiriesBody = pick(
    pageData?.enquiriesBodyNo,
    pageData?.enquiriesBodyEn,
    'Informasjon du oppgir i kontaktskjemaet brukes utelukkende til dialog om ditt prosjekt, og deles aldri med andre. Ønsker du innsyn eller sletting av dine opplysninger, ta kontakt på {{email}}.',
    'Information provided in the contact form is used solely for dialogue regarding your project and is never shared with third parties. For access to or deletion of your details, please contact {{email}}.'
  );
  const analyticsHeading = pick(pageData?.analyticsHeadingNo, pageData?.analyticsHeadingEn, 'Informasjonskapsler og analyse', 'Analytics & Cookies');
  const analyticsBody = pick(
    pageData?.analyticsBodyNo,
    pageData?.analyticsBodyEn,
    'Nettsiden benytter ingen tredjeparts sporings-, markedsførings- eller analysekapsler.',
    'This website does not use third-party tracking, advertising cookies, or behavioural profiling.'
  );
  const copyrightHeading = pick(pageData?.copyrightHeadingNo, pageData?.copyrightHeadingEn, 'Opphavsrett', 'Copyright');
  const copyrightBody = pick(
    pageData?.copyrightBodyNo,
    pageData?.copyrightBodyEn,
    'Alt materiale på disse sidene er opphavsrettslig beskyttet. Tekst, bilder og tegninger kan ikke kopieres, videreformidles eller benyttes uten skriftlig forhåndstillatelse.',
    'All material on these pages is protected by copyright. Text, images, and drawings may not be copied, distributed, or used without prior written permission.'
  );
  const copyrightNote = pick(
    pageData?.copyrightNoteNo,
    pageData?.copyrightNoteEn,
    'Dersom en kreditering mangler eller ikke er oppgitt korrekt, vennligst ta kontakt på {{email}} slik at vi kan oppdatere siden.',
    'If a credit is missing or incorrectly noted, please contact us at {{email}} so we can update the page.'
  );
  const websiteHeading = pick(pageData?.websiteHeadingNo, pageData?.websiteHeadingEn, 'Nettside', 'Website');
  const websiteCredit = pick(pageData?.websiteCreditNo, pageData?.websiteCreditEn, 'Designet og utviklet av Øystein Arbo studio', 'Designed and built by Øystein Arbo studio');
  const imprintHeading = pick(pageData?.imprintHeadingNo, pageData?.imprintHeadingEn, 'Impressum', 'Imprint');

  // Ekstraher unike fotografer og visualiseringsstudioer, alfabetisk sortert (aldri duplikater)
  const photographersList = useMemo(() => {
    const namesMap = new Map<string, string>(); // lowercase -> display name

    credits.forEach((item) => {
      const stringsToProcess: string[] = [];
      if (typeof item === 'string') {
        stringsToProcess.push(item);
      } else if (item) {
        if (item.photographer) stringsToProcess.push(item.photographer);
        if (item.renderingFirm) stringsToProcess.push(item.renderingFirm);
      }

      stringsToProcess.forEach((raw) => {
        raw.split(',').forEach((name) => {
          const trimmed = name.trim();
          if (trimmed) {
            const key = trimmed.toLowerCase();
            if (!namesMap.has(key)) {
              namesMap.set(key, trimmed);
            }
          }
        });
      });
    });

    const uniqueNames = Array.from(namesMap.values());

    // Fallback hvis ingen er hentet fra Sanity ennå
    if (uniqueNames.length === 0) {
      ['Elisabeth Heier', 'Ivar Kvaal', 'Mir', 'NRML Studio'].forEach((n) => uniqueNames.push(n));
    }

    return uniqueNames.sort((a, b) => a.localeCompare(b, 'nb'));
  }, [credits]);

  const photographersString = photographersList.join(', ');

  const formattedAddress = address.replace(/\n+/g, ', ').trim();

  return (
    <div className="w-full px-side-padding pt-content-top mb-mobile-module-gap md:landscape:mb-42 xl:mb-42">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-fm-2">
        <div className="md:col-span-12 xl:col-start-3 xl:col-span-8">
          <div className="text-measure flex flex-col text-black text-[1.125rem] md:text-[1.2rem] leading-(--line-height) hyphens-none">
            {/* Page Title */}
            <div>
              <h1 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                {pageTitle}
              </h1>
            </div>

            {/* 1. Privacy Policy */}
            <div className="border-t border-black pt-1.5 mt-[calc(3.5*var(--fm))]">
              <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                {privacyHeading}
              </h2>

              <div className="flex flex-col leading-(--line-height)">
                <p>{renderWithEmail(privacyIntro, contactEmail)}</p>
                <div className="mt-[1.5em]">
                  <h3 className="font-normal mb-0 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                    {enquiriesHeading}
                  </h3>
                  <p>{renderWithEmail(enquiriesBody, contactEmail)}</p>
                </div>
                <div className="mt-[1.5em]">
                  <h3 className="font-normal mb-0 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                    {analyticsHeading}
                  </h3>
                  <p>{renderWithEmail(analyticsBody, contactEmail)}</p>
                </div>
              </div>
            </div>

            {/* 2. Copyright */}
            <div className="border-t border-black pt-1.5 mt-[calc(3.5*var(--fm))]">
              <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                {copyrightHeading}
              </h2>
              <div className="flex flex-col leading-(--line-height)">
                <p>
                  &copy;{currentYear} {studioName}. {isEn ? 'All rights reserved.' : 'Alle rettigheter reservert.'}
                </p>

                <p className="mt-half">{renderWithEmail(copyrightBody, contactEmail)}</p>
                <p>
                  {isEn
                    ? `Photography and visualisations have been provided by: ${photographersString}.`
                    : `Fotografier og visualiseringer er levert av: ${photographersString}.`}
                </p>
                <p className="mt-half">{renderWithEmail(copyrightNote, contactEmail)}</p>
              </div>
            </div>

            {/* 3. Website */}
            <div className="border-t border-black pt-1.5 mt-[calc(3.5*var(--fm))]">
              <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                {websiteHeading}
              </h2>
              <p className="leading-(--line-height)">{websiteCredit}</p>
            </div>

            {/* 4. Imprint */}
            <div className="border-t border-black pt-1.5 mt-[calc(3.5*var(--fm))]">
              <h2 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
                {imprintHeading}
              </h2>
              <div className="leading-(--line-height)">
                {isEn ? (
                  <>
                    {studioName}, registered in Norway<br />
                    Registered office: {formattedAddress}<br />
                    Organisation number <span className="whitespace-nowrap">{orgNumber}</span>
                  </>
                ) : (
                  <>
                    {studioName}, registrert i Foretaksregisteret<br />
                    Forretningsadresse: {formattedAddress}<br />
                    Organisasjonsnummer <span className="whitespace-nowrap">{orgNumber}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
