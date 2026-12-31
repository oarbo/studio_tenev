'use client';

import React from 'react';
import ServicesList, { type ServicePhase } from '@/components/ServicesList';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';

export interface ServicesPageData {
  headingNo?: string;
  headingEn?: string;
  introNo?: string;
  introEn?: string;
  ctaLabelNo?: string;
  ctaLabelEn?: string;
  phases?: Array<{
    _key?: string;
    id?: string;
    title?: string;
    titleEn?: string;
    description?: string;
    descriptionEn?: string;
  }>;
}

const DEFAULT_INTRO_NO =
  'Studio Tenev tilbyr helhetlig arkitekturprosjektering for både private og profesjonelle oppdragsgivere – fra idé og reguleringsavklaring til detaljtegninger og oppfølging på byggeplass.\n\nVi er med deg gjennom hele design- og byggeprosessen. Uansett om du planlegger en ny enebolig, en fritidsbolig, et tilbygg, en ombygging eller eiendomsutvikling i større skala, er vårt mål å realisere det fulle potensialet i hvert prosjekt gjennom tett dialog og faglig presisjon.';

const DEFAULT_INTRO_EN =
  'Studio Tenev offers comprehensive architectural design for both private and commercial clients – from initial concepts and zoning analysis to detailed construction documents and site supervision.\n\nWe guide you through the entire design and construction process. Whether you are planning a new private residence, a holiday home, an extension, a renovation, or property development on a larger scale, our goal is to realise the full potential of each project through close dialogue and architectural precision.';

export default function TjenesterContent({ data }: { data?: ServicesPageData | null }) {
  const { locale } = useLanguage();
  const isEn = locale === 'en';
  const lang = isEn ? 'en-GB' : 'nb';

  const heading = isEn
    ? data?.headingEn || data?.headingNo || 'Services'
    : data?.headingNo || 'Tjenester';

  const introRaw = isEn
    ? data?.introEn || data?.introNo || DEFAULT_INTRO_EN
    : data?.introNo || DEFAULT_INTRO_NO;

  const introParagraphs = introRaw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const mappedPhases: ServicePhase[] | undefined =
    data?.phases && data.phases.length > 0
      ? data.phases
          .filter((p) => Boolean(p?.title || p?.titleEn))
          .map((p, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            return {
              id: p.id?.trim() || p._key || `fase-${num}`,
              number: num,
              title: p.title || p.titleEn || '',
              titleEn: p.titleEn || p.title || '',
              description: p.description || p.descriptionEn || '',
              descriptionEn: p.descriptionEn || p.description || '',
            };
          })
      : undefined;

  const ctaLabel = isEn
    ? data?.ctaLabelEn || data?.ctaLabelNo || undefined
    : data?.ctaLabelNo || undefined;

  return (
    <div className="w-full px-side-padding pt-content-top mb-mobile-module-gap md:landscape:mb-42 xl:mb-42">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1 gap-y-fm-2">
        <div className="md:col-span-12 xl:col-start-3 xl:col-span-8">
          <div className="text-measure flex flex-col text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
            <h1 className="font-normal mb-4 text-[1.125rem] md:text-[1.2rem] leading-(--line-height)">
              {heading}
            </h1>

            <div className="mb-[calc(3.5*var(--fm))]">
              {introParagraphs.map((para, idx) => (
                <p key={idx}>{renderTypography(para, lang)}</p>
              ))}
              <p className="text-black">
                {renderTypography(
                  isEn
                    ? 'Smaller projects typically begin with a site visit (01) and an informal conversation about possibilities and scope. You do not need to know which phases you require in advance – we will help define the right path forward.'
                    : 'Mindre prosjekter starter vanligvis med befaring (01) og en uforpliktende prat om muligheter og rammer. Du trenger ikke vite hvilke faser du behøver på forhånd – vi hjelper deg å avklare riktig omfang.',
                  lang
                )}
              </p>
            </div>

            {/* Faser */}
            <ServicesList phases={mappedPhases} ctaLabel={ctaLabel} />
          </div>
        </div>
      </div>
    </div>
  );
}
