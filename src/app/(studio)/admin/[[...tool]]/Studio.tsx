'use client';

import { NextStudio } from 'next-sanity/studio';
import config from '../../../../../sanity.config';

export default function Studio() {
  return (
    <>
      <style>{`
        html {
          font-size: 16px !important;
        }

        /* Fiks Sanity v5 DateTimeInput dobbel topp-padding i flerkolonne-fieldsets (f.eks. Dato & Kategori) */
        [data-testid^="field-"] > div:has(> [data-max-avatars][data-position="top"]) > div:first-child:has([data-ui="fieldHeaderContentBox"]) {
          padding-top: 0 !important;
        }
        [data-testid^="field-"] > div > [data-max-avatars][data-position="top"]:empty {
          display: none !important;
        }

        /* Vis 'Norsk tekst...' / 'Engelsk tekst...' i tomme Portable Text-felt i stedet for 'Empty' */
        [data-st-lang] [data-testid="pt-input-placeholder"] {
          font-size: 0 !important;
        }
        [data-st-lang="no"] [data-testid="pt-input-placeholder"]::after {
          content: 'Norsk tekst...';
          font-size: 0.9375rem;
        }
        [data-st-lang="en"] [data-testid="pt-input-placeholder"]::after {
          content: 'Engelsk tekst...';
          font-size: 0.9375rem;
        }
      `}</style>
      <NextStudio config={config} />
    </>
  );
}
