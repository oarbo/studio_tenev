import { defineType, defineField } from 'sanity';
import AutocompleteStringInput from '../components/AutocompleteStringInput';
import ArrayTagsAutocompleteInput from '../components/ArrayTagsAutocompleteInput';
import BulkMediaSelectInput from '../components/BulkMediaSelectInput';
import MultiNameTagsInput from '../components/MultiNameTagsInput';
import CoverImagePickerInput from '../components/CoverImagePickerInput';
import {
  BilingualField,
  TranslateStringInput,
  TranslateTextInput,
  TranslateBlockInput,
} from '../components/TranslateInputs';

const currentYear = new Date().getFullYear();
const yearOptions = [];
for (let i = currentYear + 5; i >= currentYear - 40; i--) {
  yearOptions.push({ title: i.toString(), value: i });
}

export const projectType = defineType({
  name: 'project',
  title: 'Prosjekt',
  type: 'document',
  groups: [
    { name: 'content', title: 'Prosjektside', default: true },
    { name: 'overview', title: 'Oversikt & Forside' },
    { name: 'seo', title: 'SEO' },
  ],
  fieldsets: [
    {
      name: 'titleGroup',
      title: 'Tittel',
      options: { columns: 2 },
    },
    {
      name: 'locationGroup',
      title: 'Sted',
      description: 'Land og kjente stedsnavn oversettes automatisk til engelsk (f.eks. Norge → Norway, Köln → Cologne).',
      options: { columns: 2 },
    },
    {
      name: 'years',
      title: 'År',
      options: { columns: 2 },
    },
    {
      name: 'roleGroup',
      title: 'Rolle / Leveranse (Valgfritt)',
      options: { columns: 2 },
    },
    {
      name: 'creditsGroup',
      title: 'Kreditering (Valgfritt)',
      description: 'Vises nederst i metadata-listen på prosjektsiden når feltene er fylt ut.',
      options: { collapsible: true, collapsed: false },
    },
    {
      name: 'coverImageGroup',
      title: 'Visningsbilde (Desktop & Mobil)',
      description: 'Valgfritt. Lar deg velge eget hovedbilde for desktop og mobil. Hvis feltene står tomme, brukes første bilde i Toppkarusellen på desktop og første portrettbilde på mobil.',
      options: { columns: 2 },
    },
    {
      name: 'summaryGroup',
      title: 'Kort prosjektbeskrivelse for /work-listen (Valgfritt)',
      description: 'La stå tomt for å hente første tekstblokk fra Sidebyggeren automatisk.',
      options: { columns: 2 },
    },
    {
      name: 'visibilityGroup',
      title: 'Synlighet på /work',
      options: { columns: 3 },
    },
    {
      name: 'landingMediaGroup',
      title: 'Alternativ forside-visning (Forside-grid, valgfritt)',
      options: { columns: 2, collapsible: true, collapsed: true },
    },
  ],
  fields: [
    // =========================================================
    // 1. TOPP: TITTEL, SLUG & HOVEDKATEGORI
    // =========================================================
    defineField({
      name: 'title',
      title: 'Norsk',
      type: 'string',
      fieldset: 'titleGroup',
      group: ['content', 'overview'],
      components: { field: BilingualField, input: TranslateStringInput },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'titleEn',
      title: 'Engelsk',
      type: 'string',
      fieldset: 'titleGroup',
      group: ['content', 'overview'],
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'slug',
      title: 'Slug (URL)',
      type: 'slug',
      group: 'content',
      description: 'Nettadressen til prosjektsiden (f.eks. studiotenev.com/work/geilo). Klikk «Generate» for å lage den automatisk fra tittelen – unngå å endre den etter publisering så lenker ikke brytes.',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Hovedkategori (filter på /work)',
      type: 'string',
      group: ['content', 'overview'],
      options: {
        list: [
          { title: 'Bolig', value: 'bolig' },
          { title: 'Næring', value: 'naering' },
          { title: 'Destinasjonsutvikling', value: 'destinasjonsutvikling' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      validation: (Rule) => Rule.required(),
    }),

    // =========================================================
    // 2. TOPPKARUSELL (Øverst på prosjektsiden)
    // =========================================================
    defineField({
      name: 'carouselMedia',
      title: 'Toppkarusell (Bilder og video)',
      description: 'Bildene og/eller videoene som vises øverst på prosjektsiden. Første bilde brukes automatisk som desktop-visningsbilde og første portrettbilde som mobil-visningsbilde (kan overstyres under Oversikt & Forside).',
      type: 'array',
      group: 'content',
      components: { input: BulkMediaSelectInput },
      options: {
        sortable: true,
      },
      of: [
        {
          type: 'image',
          title: 'Bilde',
          options: { hotspot: true },
          fieldsets: [
            {
              name: 'captionGroup',
              title: 'Bildetekst / Caption',
              options: { columns: 2 },
            },
            {
              name: 'mobileOverrideGroup',
              title: 'Desktop / Mobil (synlighet, eget bilde & crop)',
              description: 'Mobil bruker desktop-bildet som standard. Skjul enkeltbilder eller last opp/velg et eget bilde (f.eks. stående format eller egen crop) kun for mobil.',
              options: { columns: 2, collapsible: true, collapsed: true },
            },
          ],
          fields: [
            defineField({
              name: 'alt',
              type: 'string',
              title: 'Alternativ tekst (SEO og tilgjengelighet)',
            }),
            defineField({
              name: 'caption',
              type: 'string',
              title: 'Norsk',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'captionEn',
              type: 'string',
              title: 'Engelsk',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'hideOnDesktop',
              type: 'boolean',
              title: 'Skjul på desktop',
              fieldset: 'mobileOverrideGroup',
              initialValue: false,
            }),
            defineField({
              name: 'hideOnMobile',
              type: 'boolean',
              title: 'Skjul på mobil',
              fieldset: 'mobileOverrideGroup',
              initialValue: false,
            }),
            defineField({
              name: 'mobileImage',
              type: 'image',
              title: 'Alternativt mobilbilde / egen crop (valgfritt)',
              description: 'La stå tomt for å bruke desktop-bildet. Du kan også velge samme bilde fra arkivet for å sette egen crop/hotspot kun for mobil.',
              fieldset: 'mobileOverrideGroup',
              options: { hotspot: true },
              fields: [
                defineField({
                  name: 'alt',
                  type: 'string',
                  title: 'Alternativ tekst (mobil, valgfri)',
                }),
              ],
            }),
          ],
          preview: {
            select: {
              media: 'asset',
              alt: 'alt',
              caption: 'caption',
            },
            prepare(selection) {
              return {
                title: selection.alt || selection.caption || 'Bilde',
                subtitle: 'Bilde i karusell',
                media: selection.media,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'carouselVideo',
          title: 'Video (MP4)',
          fields: [
            defineField({
              name: 'video',
              title: 'Videofil (MP4)',
              description: 'Last opp en MP4-video som spilles automatisk i loop.',
              type: 'file',
              options: { accept: 'video/mp4,video/*' },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'poster',
              title: 'Plakatbilde / Thumbnail (Valgfri)',
              description: 'Bilde som vises før videoen starter.',
              type: 'image',
              options: { hotspot: true },
            }),
            defineField({
              name: 'alt',
              title: 'Tittel / Beskrivelse',
              type: 'string',
            }),
            defineField({
              name: 'aspectRatio',
              title: 'Bredde/høyde-forhold (Format)',
              description: 'La stå tom for automatisk tilpasning til videoens faktiske format.',
              type: 'number',
              options: {
                list: [
                  { title: 'Automatisk (anbefalt)', value: 0 },
                  { title: '16:9 (Landskap / standard)', value: 1.777 },
                  { title: '4:3', value: 1.333 },
                  { title: '1:1 (Kvadratisk)', value: 1.0 },
                  { title: '3:2', value: 1.5 },
                  { title: '4:5 (Stående / Instagram)', value: 0.8 },
                  { title: '9:16 (Vertikal / stående)', value: 0.5625 },
                ],
              },
            }),
          ],
          preview: {
            select: {
              title: 'alt',
              media: 'poster',
            },
            prepare(selection) {
              return {
                title: selection.title || 'Video (MP4)',
                subtitle: 'Autoplay-video i karusell',
                media: selection.media,
              };
            },
          },
        },
      ],
    }),

    // =========================================================
    // 3. METADATA-LISTEN (Samme rekkefølge som på prosjektsiden)
    //    Sted (Stedsnavn + Land) → Type → Team → Oppdragsgiver → Størrelse → År → Status
    // =========================================================
    defineField({
      name: 'location',
      title: 'Stedsnavn',
      placeholder: 'f.eks. Geilo',
      type: 'string',
      fieldset: 'locationGroup',
      group: 'content',
      components: { input: AutocompleteStringInput },
    }),
    defineField({
      name: 'country',
      title: 'Land',
      placeholder: 'f.eks. Norge',
      type: 'string',
      fieldset: 'locationGroup',
      group: 'content',
      initialValue: 'Norge',
      components: { input: AutocompleteStringInput },
    }),
    defineField({
      name: 'type',
      title: 'Type / Tags',
      description: 'F.eks. Enebolig, Hytte, Transformasjon, Klinikk, Museum. Skriv og trykk Enter.',
      type: 'array',
      group: 'content',
      of: [{ type: 'string' }],
      components: { input: ArrayTagsAutocompleteInput },
    }),
    defineField({
      name: 'role',
      title: 'Norsk',
      placeholder: 'f.eks. Ansvarlig søker, Skisseprosjekt, Detaljprosjektering',
      type: 'string',
      fieldset: 'roleGroup',
      group: 'content',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'roleEn',
      title: 'Engelsk',
      placeholder: 'e.g. Lead architect, Concept design, Detailed design',
      type: 'string',
      fieldset: 'roleGroup',
      group: 'content',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'team',
      title: 'Team',
      description: 'Teammedlemmer på prosjektet (vises som «Navn 1, Navn 2 & Navn 3»). Skriv navn og trykk Enter.',
      type: 'array',
      group: 'content',
      of: [{ type: 'string' }],
      components: { input: ArrayTagsAutocompleteInput },
    }),
    defineField({
      name: 'client',
      title: 'Oppdragsgiver (Client)',
      description: 'Skriv navn og trykk Enter for å legge til én eller flere oppdragsgivere.',
      placeholder: 'Skriv navn og trykk Enter...',
      type: 'string',
      group: 'content',
      components: { input: MultiNameTagsInput },
    }),
    defineField({
      name: 'size',
      title: 'Størrelse (Size)',
      type: 'object',
      group: 'content',
      options: { columns: 2 },
      fields: [
        {
          name: 'value',
          title: 'Areal',
          type: 'number',
          placeholder: 'f.eks. 250',
          validation: (Rule) => Rule.min(0).error('Areal kan ikke være negativt.'),
        },
        {
          name: 'unit',
          title: 'Måleenhet',
          type: 'string',
          initialValue: ' m²',
          readOnly: true,
        },
      ],
    }),
    defineField({
      name: 'startYear',
      title: 'Startår',
      type: 'number',
      fieldset: 'years',
      group: 'content',
      initialValue: currentYear,
      options: {
        list: yearOptions,
        layout: 'dropdown',
      },
    }),
    defineField({
      name: 'completionYear',
      title: 'Sluttår',
      type: 'number',
      fieldset: 'years',
      group: 'content',
      options: {
        list: yearOptions,
        layout: 'dropdown',
      },
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      group: 'content',
      options: {
        list: [
          { title: 'Ferdigstilt', value: 'Ferdigstilt' },
          { title: 'Bygget', value: 'Bygget' },
          { title: 'Under bygging', value: 'Under bygging' },
          { title: 'Under utvikling', value: 'Under utvikling' },
          { title: 'I prosjektering', value: 'I prosjektering' },
          { title: 'Konkurranse', value: 'Konkurranse' },
          { title: 'Konsept', value: 'Konsept' },
          { title: 'Idéprosjekt', value: 'Ideprosjekt' },
          { title: 'Ikke realisert', value: 'Ikke realisert' },
        ],
        layout: 'dropdown',
      },
    }),
    defineField({
      name: 'contractor',
      title: 'Entreprenør (Contractor)',
      description: 'Skriv navn og trykk Enter for å legge til én eller flere entreprenører.',
      placeholder: 'Skriv navn og trykk Enter...',
      type: 'string',
      fieldset: 'creditsGroup',
      group: 'content',
      components: { input: MultiNameTagsInput },
    }),
    defineField({
      name: 'photographer',
      title: 'Fotograf (Photographer)',
      description: 'Skriv navn og trykk Enter for å legge til én eller flere fotografer.',
      placeholder: 'Skriv navn og trykk Enter...',
      type: 'string',
      fieldset: 'creditsGroup',
      group: 'content',
      components: { input: MultiNameTagsInput },
    }),
    defineField({
      name: 'renderingFirm',
      title: 'Rendring (Rendering)',
      description: 'Skriv navn og trykk Enter for å legge til én eller flere rendringsstudioer/illustratører.',
      placeholder: 'Skriv navn og trykk Enter...',
      type: 'string',
      fieldset: 'creditsGroup',
      group: 'content',
      components: { input: MultiNameTagsInput },
    }),

    // =========================================================
    // 4. SIDEBYGGER (Brødtekst, nyheter, bilder, kolonner, karuseller)
    // =========================================================
    defineField({
      name: 'contentBlocks',
      title: 'Sidebygger',
      description: 'Bygg innholdet under metadata-listen: tekst, nyhetsliste, bilder, kolonner, autoplay-videoer og karuseller. Blokker kan dras opp og ned.',
      type: 'array',
      group: 'content',
      of: [
        {
          type: 'object',
          name: 'textBlock',
          title: 'Tekstblokk',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Tittel / Overskrift (Valgfri)',
              options: { columns: 2 }
            },
            {
              name: 'textGroup',
              title: 'Tekst',
              options: { columns: 2 }
            }
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'text',
              title: 'Norsk',
              type: 'array',
              fieldset: 'textGroup',
              components: { field: BilingualField, input: TranslateBlockInput },
              of: [{ type: 'block' }]
            }),
            defineField({
              name: 'textEn',
              title: 'Engelsk',
              type: 'array',
              fieldset: 'textGroup',
              components: { field: BilingualField, input: TranslateBlockInput },
              of: [{ type: 'block' }]
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', blocks: 'text', disabled: 'disabled' },
            prepare(selection: { title?: string; blocks?: Array<{ _type?: string; children?: Array<{ _type?: string; text?: string }> }>; disabled?: boolean }) {
              const block = (selection.blocks || []).find((b) => b._type === 'block');
              const text = block
                ? block.children
                    ?.filter((c) => c._type === 'span')
                    ?.map((c) => c.text || '')
                    ?.join('')
                : '';
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              const baseTitle = selection.title ? `Tekst: ${selection.title}` : (text ? `Tekst: ${text.slice(0, 40)}...` : 'Tekstblokk');
              return {
                title: `${prefix}${baseTitle}`,
                subtitle: selection.title ? text : ''
              };
            }
          }
        },
        {
          type: 'object',
          name: 'imageBlock',
          title: 'Bildeblokk',
          fieldsets: [
            {
              name: 'captionGroup',
              title: 'Bildetekst / Caption',
              options: { columns: 2 }
            }
          ],
          fields: [
            defineField({
              name: 'image',
              title: 'Bilde',
              type: 'image',
              options: { hotspot: true },
              fields: [
                defineField({
                  name: 'alt',
                  title: 'Alternativ tekst (SEO og tilgjengelighet)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'caption',
              title: 'Norsk',
              type: 'string',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'captionEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'size',
              title: 'Bildestørrelse',
              type: 'string',
              initialValue: 'medium',
              options: {
                list: [
                  { title: '2 kolonner (x-small)', value: 'xsmall' },
                  { title: '4 kolonner', value: 'small' },
                  { title: '6 kolonner', value: 'medium' },
                  { title: '8 kolonner', value: 'large' },
                  { title: 'Fullskjerm', value: 'full' }
                ],
                layout: 'radio'
              }
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { media: 'image', caption: 'caption', size: 'size', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Bildeblokk (${selection.size || 'medium'})`,
                subtitle: selection.caption || '',
                media: selection.media
              }
            }
          }
        },
        {
          type: 'object',
          name: 'videoBlock',
          title: 'Videoblokk (Autoplay MP4)',
          fieldsets: [
            {
              name: 'captionGroup',
              title: 'Videotekst / Caption',
              options: { columns: 2 }
            }
          ],
          fields: [
            defineField({
              name: 'video',
              title: 'Autoplay Video (MP4)',
              type: 'file',
              description: 'Last opp en MP4-video som spilles automatisk uten lyd.',
              options: { accept: 'video/mp4' }
            }),
            defineField({
              name: 'caption',
              title: 'Norsk',
              type: 'string',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'captionEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'captionGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'size',
              title: 'Videostørrelse',
              type: 'string',
              initialValue: 'medium',
              options: {
                list: [
                  { title: '2 kolonner (x-small)', value: 'xsmall' },
                  { title: '4 kolonner', value: 'small' },
                  { title: '6 kolonner', value: 'medium' },
                  { title: '8 kolonner', value: 'large' },
                  { title: 'Fullskjerm', value: 'full' }
                ],
                layout: 'radio'
              }
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { caption: 'caption', size: 'size', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Videoblokk (${selection.size || 'large'})`,
                subtitle: selection.caption || ''
              }
            }
          }
        },
        {
          type: 'object',
          name: 'carouselBlock',
          title: 'Karusell / Slideshow (Bilder og Video)',
          description: 'Horisontal karusell eller slideshow med bilder og/eller autoplay-videoer (MP4). Kan vise ett bilde om gangen (slideshow) eller rullende bånd (karusell). Størrelse kan styres individuelt per bilde.',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Tittel / Overskrift (Valgfri)',
              options: { columns: 2 }
            }
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'singleSlide',
              title: 'Vis kun ett bilde om gangen (Slideshow-modus)',
              description: 'Når denne er på, vises kun det aktive bildet/videoen sentrert (slideshow) uten at forrige og neste bilde titter inn på sidene. Når denne er av, vises et rullende bånd hvor neste/forrige bilde titter inn på sidene (karusell).',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'items',
              title: 'Medier i karusellen / slideshowet (Bilder og video)',
              type: 'array',
              components: { input: BulkMediaSelectInput },
              options: {
                sortable: true,
              },
              of: [
                {
                  type: 'image',
                  title: 'Bilde',
                  options: { hotspot: true },
                  fieldsets: [
                    {
                      name: 'captionGroup',
                      title: 'Bildetekst / Caption',
                      options: { columns: 2 },
                    },
                    {
                      name: 'mobileOverrideGroup',
                      title: 'Desktop / Mobil (synlighet, eget bilde & crop)',
                      description: 'Mobil bruker desktop-bildet som standard. Skjul enkeltbilder eller last opp/velg et eget bilde (f.eks. stående format eller egen crop) kun for mobil.',
                      options: { columns: 2, collapsible: true, collapsed: true },
                    },
                  ],
                  fields: [
                    defineField({
                      name: 'size',
                      title: 'Bildestørrelse',
                      description: 'Standard bruker karusellens faste høyde. Du kan også velge egendefinert størrelse eller fullskjerm.',
                      type: 'string',
                      initialValue: 'default',
                      options: {
                        list: [
                          { title: 'Standard (Karusellhøyde, proporsjonal bredde)', value: 'default' },
                          { title: 'Stor', value: 'large' },
                          { title: 'Medium', value: 'medium' },
                          { title: 'Liten', value: 'small' },
                          { title: 'Ekstra liten', value: 'xsmall' },
                          { title: 'Fullskjerm – bredde (Full bredde ut til venstre og høyre kant)', value: 'full' },
                          { title: 'Fullskjerm – høyde (Full høyde ut til topp og bunn, for høydeformater)', value: 'fullHeight' },
                        ],
                        layout: 'radio',
                      },
                    }),
                    defineField({
                      name: 'alt',
                      type: 'string',
                      title: 'Alternativ tekst (SEO og tilgjengelighet)',
                    }),
                    defineField({
                      name: 'caption',
                      type: 'string',
                      title: 'Norsk',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'captionEn',
                      type: 'string',
                      title: 'Engelsk',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'hideOnDesktop',
                      type: 'boolean',
                      title: 'Skjul på desktop',
                      fieldset: 'mobileOverrideGroup',
                      initialValue: false,
                    }),
                    defineField({
                      name: 'hideOnMobile',
                      type: 'boolean',
                      title: 'Skjul på mobil',
                      fieldset: 'mobileOverrideGroup',
                      initialValue: false,
                    }),
                    defineField({
                      name: 'mobileImage',
                      type: 'image',
                      title: 'Alternativt mobilbilde / egen crop (valgfritt)',
                      description: 'La stå tomt for å bruke desktop-bildet. Du kan også velge samme bilde fra arkivet for å sette egen crop/hotspot kun for mobil.',
                      fieldset: 'mobileOverrideGroup',
                      options: { hotspot: true },
                      fields: [
                        defineField({
                          name: 'alt',
                          type: 'string',
                          title: 'Alternativ tekst (mobil, valgfri)',
                        }),
                      ],
                    }),
                  ],
                  preview: {
                    select: {
                      media: 'asset',
                      alt: 'alt',
                      caption: 'caption',
                      size: 'size',
                    },
                    prepare(selection) {
                      const sizeMap: Record<string, string> = {
                        full: 'Full bredde',
                        fullHeight: 'Full høyde',
                        large: 'Stor',
                        medium: 'Medium',
                        small: 'Liten',
                        xsmall: 'Ekstra liten',
                        default: 'Standard',
                      };
                      const sizeName = sizeMap[selection.size] || 'Standard';
                      return {
                        title: selection.alt || selection.caption || 'Bilde',
                        subtitle: `Bilde [${sizeName}]`,
                        media: selection.media,
                      };
                    },
                  },
                },
                {
                  type: 'object',
                  name: 'carouselVideo',
                  title: 'Video (MP4)',
                  fields: [
                    defineField({
                      name: 'size',
                      title: 'Videostørrelse',
                      description: 'Standard bruker karusellens faste høyde. Du kan også velge egendefinert størrelse eller fullskjerm.',
                      type: 'string',
                      initialValue: 'default',
                      options: {
                        list: [
                          { title: 'Standard (Karusellhøyde, proporsjonal bredde)', value: 'default' },
                          { title: 'Stor', value: 'large' },
                          { title: 'Medium', value: 'medium' },
                          { title: 'Liten', value: 'small' },
                          { title: 'Ekstra liten', value: 'xsmall' },
                          { title: 'Fullskjerm – bredde (Full bredde ut til venstre og høyre kant)', value: 'full' },
                          { title: 'Fullskjerm – høyde (Full høyde ut til topp og bunn, for høydeformater)', value: 'fullHeight' },
                        ],
                        layout: 'radio',
                      },
                    }),
                    defineField({
                      name: 'video',
                      title: 'Videofil (MP4)',
                      type: 'file',
                      options: { accept: 'video/mp4,video/*' },
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: 'poster',
                      title: 'Plakatbilde / Thumbnail (Valgfri)',
                      type: 'image',
                      options: { hotspot: true },
                    }),
                    defineField({
                      name: 'alt',
                      title: 'Tittel / Beskrivelse',
                      type: 'string',
                    }),
                    defineField({
                      name: 'aspectRatio',
                      title: 'Bredde/høyde-forhold (Format)',
                      description: 'La stå tom for automatisk tilpasning til videoens faktiske format.',
                      type: 'number',
                      options: {
                        list: [
                          { title: 'Automatisk (anbefalt)', value: 0 },
                          { title: '16:9 (Landskap / standard)', value: 1.777 },
                          { title: '4:3', value: 1.333 },
                          { title: '1:1 (Kvadratisk)', value: 1.0 },
                          { title: '3:2', value: 1.5 },
                          { title: '4:5 (Stående / Instagram)', value: 0.8 },
                          { title: '9:16 (Vertikal / stående)', value: 0.5625 },
                        ],
                      },
                    }),
                  ],
                  preview: {
                    select: {
                      title: 'alt',
                      media: 'poster',
                      size: 'size',
                    },
                    prepare(selection) {
                      const sizeMap: Record<string, string> = {
                        full: 'Full bredde',
                        fullHeight: 'Full høyde',
                        large: 'Stor',
                        medium: 'Medium',
                        small: 'Liten',
                        xsmall: 'Ekstra liten',
                        default: 'Standard',
                      };
                      const sizeName = sizeMap[selection.size] || 'Standard';
                      return {
                        title: selection.title || 'Video (MP4)',
                        subtitle: `Autoplay-video [${sizeName}]`,
                        media: selection.media,
                      };
                    },
                  },
                },
              ],
            }),
          ],
          preview: {
            select: {
              title: 'title',
              items: 'items',
              singleSlide: 'singleSlide',
              disabled: 'disabled',
            },
            prepare(selection: { title?: string; items?: Array<{ size?: string }>; singleSlide?: boolean; disabled?: boolean }) {
              const count = Array.isArray(selection.items) ? selection.items.length : 0;
              const modeLabel = selection.singleSlide ? ' (1 om gangen)' : ' (Karusell)';
              const hasFull = Array.isArray(selection.items) && selection.items.some((it) => it?.size === 'full');
              const fullLabel = hasFull ? ' [Har fullskjerm]' : '';
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title ? `${selection.title}` : `Karusell / Slideshow`}${modeLabel}${fullLabel}`,
                subtitle: `${count} medier lagt til`,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'slideshowBlock',
          title: '⚠️ Slideshow (Utgått – bruk Karusell / Slideshow)',
          description: 'Denne blokken er slått sammen med Karusell. Bruk "Karusell / Slideshow" ovenfor for å legge til nye slideshows eller karuseller.',
          deprecated: {
            reason: 'Slått sammen med Karusell / Slideshow.',
          },
          fields: [
            defineField({
              name: 'title',
              title: 'Tittel / Overskrift (Valgfri)',
              type: 'string'
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'size',
              title: 'Slideshow-størrelse',
              type: 'string',
              initialValue: 'medium',
              options: {
                list: [
                  { title: '2 kolonner (x-small)', value: 'xsmall' },
                  { title: '4 kolonner', value: 'small' },
                  { title: '6 kolonner', value: 'medium' },
                  { title: '8 kolonner', value: 'large' },
                  { title: 'Fullskjerm', value: 'full' }
                ],
                layout: 'radio'
              }
            }),
            defineField({
              name: 'images',
              title: 'Bilder i Karusell / Slideshow',
              type: 'array',
              options: {
                layout: 'grid'
              },
              of: [
                {
                  type: 'image',
                  options: { hotspot: true },
                  fields: [
                    { name: 'alt', type: 'string', title: 'Alt text' },
                    { name: 'caption', type: 'string', title: 'Bildetekst / Caption' }
                  ]
                }
              ]
            })
          ],
          preview: {
            select: { title: 'title', images: 'images', size: 'size', disabled: 'disabled' },
            prepare(selection) {
              const count = selection.images ? selection.images.length : 0;
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Slideshow (${count} bilder, ${selection.size || 'medium'})`,
                subtitle: selection.title || ''
              }
            }
          }
        },
        {
          type: 'object',
          name: 'columnsBlock',
          title: 'Kolonner / Rad (2–3 kolonner)',
          fields: [
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule denne blokken fra prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'columnsCount',
              title: 'Antall kolonner',
              type: 'string',
              initialValue: 'auto',
              options: {
                list: [
                  { title: 'Auto (2 kolonner ved 2 elementer, 3 ved 3)', value: 'auto' },
                  { title: '2 kolonner', value: '2' },
                  { title: '3 kolonner', value: '3' },
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
            }),
            defineField({
              name: 'size',
              title: 'Bredde på raden',
              type: 'string',
              initialValue: 'medium',
              options: {
                list: [
                  { title: '8 kolonner (Standard innholdsbredde)', value: 'medium' },
                  { title: '12 kolonner (Full bredde)', value: 'large' },
                  { title: '6 kolonner (Smalere)', value: 'small' },
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
            }),
            defineField({
              name: 'verticalAlign',
              title: 'Vertikal justering',
              type: 'string',
              initialValue: 'top',
              options: {
                list: [
                  { title: 'Toppstilt (Standard)', value: 'top' },
                  { title: 'Sentrert', value: 'center' },
                  { title: 'Bunnstilt', value: 'bottom' },
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
            }),
            defineField({
              name: 'columns',
              title: 'Kolonner / Innhold',
              description: 'Legg til 2 eller 3 kolonner. Hver kolonne kan være et bilde, video, tekst eller stå tom/blank.',
              type: 'array',
              validation: (Rule) => Rule.max(3).error('Maks 3 kolonner per rad.'),
              of: [
                {
                  type: 'object',
                  name: 'columnImage',
                  title: 'Bilde',
                  fieldsets: [
                    {
                      name: 'captionGroup',
                      title: 'Bildetekst / Caption',
                      options: { columns: 2 }
                    }
                  ],
                  fields: [
                    defineField({
                      name: 'image',
                      title: 'Bilde',
                      type: 'image',
                      options: { hotspot: true },
                      fields: [
                        defineField({
                          name: 'alt',
                          title: 'Alternativ tekst (SEO og tilgjengelighet)',
                          type: 'string',
                        }),
                      ],
                    }),
                    defineField({
                      name: 'caption',
                      title: 'Norsk',
                      type: 'string',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'captionEn',
                      title: 'Engelsk',
                      type: 'string',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'aspectRatio',
                      title: 'Bildeformat (Valgfritt)',
                      type: 'string',
                      initialValue: 'auto',
                      options: {
                        list: [
                          { title: 'Originalt / Naturlig', value: 'auto' },
                          { title: 'Kvadratisk (1:1)', value: '1/1' },
                          { title: 'Landskap (4:3)', value: '4/3' },
                          { title: 'Landskap (16:9)', value: '16/9' },
                          { title: 'Portrett (3:4)', value: '3/4' },
                        ],
                      },
                    }),
                  ],
                  preview: {
                    select: { media: 'image', caption: 'caption' },
                    prepare(selection) {
                      return {
                        title: 'Bilde',
                        subtitle: selection.caption || '',
                        media: selection.media,
                      };
                    },
                  },
                },
                {
                  type: 'object',
                  name: 'columnVideo',
                  title: 'Video (MP4)',
                  fieldsets: [
                    {
                      name: 'captionGroup',
                      title: 'Videotekst / Caption',
                      options: { columns: 2 }
                    }
                  ],
                  fields: [
                    defineField({
                      name: 'video',
                      title: 'Autoplay Video (MP4)',
                      type: 'file',
                      options: { accept: 'video/mp4' },
                    }),
                    defineField({
                      name: 'caption',
                      title: 'Norsk',
                      type: 'string',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'captionEn',
                      title: 'Engelsk',
                      type: 'string',
                      fieldset: 'captionGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                  ],
                  preview: {
                    select: { caption: 'caption' },
                    prepare(selection) {
                      return {
                        title: 'Video (MP4)',
                        subtitle: selection.caption || '',
                      };
                    },
                  },
                },
                {
                  type: 'object',
                  name: 'columnText',
                  title: 'Tekst',
                  fieldsets: [
                    {
                      name: 'titleGroup',
                      title: 'Tittel / Overskrift (Valgfri)',
                      options: { columns: 2 }
                    },
                    {
                      name: 'textGroup',
                      title: 'Tekst',
                      options: { columns: 2 }
                    }
                  ],
                  fields: [
                    defineField({
                      name: 'title',
                      title: 'Norsk',
                      type: 'string',
                      fieldset: 'titleGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'titleEn',
                      title: 'Engelsk',
                      type: 'string',
                      fieldset: 'titleGroup',
                      components: { field: BilingualField, input: TranslateStringInput },
                    }),
                    defineField({
                      name: 'text',
                      title: 'Norsk',
                      type: 'array',
                      fieldset: 'textGroup',
                      components: { field: BilingualField, input: TranslateBlockInput },
                      of: [{ type: 'block' }],
                    }),
                    defineField({
                      name: 'textEn',
                      title: 'Engelsk',
                      type: 'array',
                      fieldset: 'textGroup',
                      components: { field: BilingualField, input: TranslateBlockInput },
                      of: [{ type: 'block' }],
                    }),
                  ],
                  preview: {
                    select: { title: 'title', blocks: 'text' },
                    prepare(selection: { title?: string; blocks?: Array<{ _type?: string; children?: Array<{ _type?: string; text?: string }> }> }) {
                      const block = (selection.blocks || []).find((b) => b._type === 'block');
                      const text = block
                        ? block.children
                            ?.filter((c) => c._type === 'span')
                            ?.map((c) => c.text || '')
                            ?.join('')
                        : '';
                      return {
                        title: selection.title ? `Tekst: ${selection.title}` : (text ? `Tekst: ${text.slice(0, 30)}...` : 'Tekst'),
                        subtitle: selection.title ? text : '',
                      };
                    },
                  },
                },
                {
                  type: 'object',
                  name: 'columnBlank',
                  title: 'Blank / Tom plass',
                  fields: [
                    defineField({
                      name: 'note',
                      title: 'Info',
                      type: 'string',
                      readOnly: true,
                      initialValue: 'Dette feltet forblir tomt for å skape luft eller asymmetri.',
                    }),
                  ],
                  preview: {
                    prepare() {
                      return {
                        title: 'Blank / Tom plass',
                        subtitle: 'Tomt felt (luft)',
                      };
                    },
                  },
                },
              ],
            }),
          ],
          preview: {
            select: { columnsCount: 'columnsCount', columns: 'columns', disabled: 'disabled' },
            prepare(selection) {
              const count = Array.isArray(selection.columns) ? selection.columns.length : 0;
              const colsText = selection.columnsCount === '3' ? '3 kolonner' : selection.columnsCount === '2' ? '2 kolonner' : `${count} kolonner (auto)`;
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Kolonner / Rad (${colsText})`,
                subtitle: `${count} elementer lagt til`,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'newsBlock',
          title: 'Nyhetsliste / Presse',
          description: 'Plasser tilknyttede nyhetssaker nøyaktig der du ønsker i sidebyggeren. La feltet stå tomt for å hente alle nyheter koblet til prosjektet automatisk.',
          fields: [
            defineField({
              name: 'items',
              title: 'Utvalgte nyhetssaker (Valgfritt)',
              description: 'La stå tomt for å vise alle nyhetssaker koblet til dette prosjektet automatisk. Velger du saker her, vises kun disse.',
              type: 'array',
              of: [{ type: 'reference', to: [{ type: 'news' }] }],
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule nyhetslisten på prosjektsiden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { items: 'items', disabled: 'disabled' },
            prepare(selection: { items?: unknown[]; disabled?: boolean }) {
              const count = Array.isArray(selection.items) ? selection.items.length : 0;
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Nyhetsliste / Presse`,
                subtitle: count > 0 ? `${count} valgte nyhetssaker` : 'Alle tilknyttede nyheter (automatisk)',
              };
            },
          },
        },
      ]
    }),

    // =========================================================
    // 5. TILKNYTTEDE NYHETSSAKER (Vises automatisk rett under brødteksten)
    // =========================================================
    defineField({
      name: 'relatedNews',
      title: 'Tilknyttede nyhetssaker / Presse',
      description: 'Valgfritt: Velg nyhetssaker som vises rett under brødteksten (før eventuelle tegninger/karuseller). For egendefinert plassering, legg til «Nyhetsliste / Presse» i Sidebyggeren over.',
      type: 'array',
      group: 'content',
      of: [{ type: 'reference', to: [{ type: 'news' }] }],
    }),

    // =========================================================
    // 6. OVERSIKT & FORSIDE (/work og /)
    // =========================================================
    defineField({
      name: 'coverImage',
      title: 'Desktop (landskap)',
      type: 'image',
      fieldset: 'coverImageGroup',
      group: 'overview',
      components: { input: CoverImagePickerInput },
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
        }),
      ],
    }),
    defineField({
      name: 'mobileCoverImage',
      title: 'Mobil (portrett)',
      type: 'image',
      fieldset: 'coverImageGroup',
      group: 'overview',
      components: { input: CoverImagePickerInput },
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
        }),
      ],
    }),
    defineField({
      name: 'summary',
      title: 'Norsk',
      type: 'text',
      rows: 4,
      fieldset: 'summaryGroup',
      group: 'overview',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'summaryEn',
      title: 'Engelsk',
      type: 'text',
      rows: 4,
      fieldset: 'summaryGroup',
      group: 'overview',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'hideFromOverview',
      title: 'Skjul fra prosjektliste',
      type: 'boolean',
      fieldset: 'visibilityGroup',
      group: 'overview',
      initialValue: false,
    }),
    defineField({
      name: 'hideFromCarousel',
      title: 'Skjul fra karusell',
      type: 'boolean',
      fieldset: 'visibilityGroup',
      group: 'overview',
      initialValue: false,
    }),
    defineField({
      name: 'hideProjectPage',
      title: 'Skjul egen prosjektside',
      type: 'boolean',
      fieldset: 'visibilityGroup',
      group: 'overview',
      initialValue: false,
    }),
    defineField({
      name: 'landingImage',
      title: 'Forsidebilde',
      type: 'image',
      fieldset: 'landingMediaGroup',
      group: 'overview',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
        }),
      ],
    }),
    defineField({
      name: 'landingVideo',
      title: 'Forsidevideo (MP4)',
      type: 'file',
      fieldset: 'landingMediaGroup',
      group: 'overview',
      options: {
        accept: 'video/mp4',
      },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
        }),
      ],
    }),

    // =========================================================
    // 7. SEO & DELING
    // =========================================================
    defineField({
      name: 'seo',
      title: 'SEO & Deling (Valgfritt)',
      type: 'seo',
      group: 'seo',
    }),

    // =========================================================
    // UTGÅTTE SKJULTE FELT (beholdes for bakoverkompatibilitet)
    // =========================================================
    defineField({
      name: 'use',
      title: 'Bruk / Formål (utgått – slått sammen med Type)',
      type: 'array',
      of: [{ type: 'string' }],
      hidden: true,
      options: {
        layout: 'tags',
      },
    }),
    defineField({
      name: 'statusEn',
      title: 'Status engelsk (utgått – oversettes automatisk)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'trashed',
      title: 'I papirkurv',
      type: 'boolean',
      initialValue: false,
      hidden: true,
    }),
    defineField({
      name: 'trashedAt',
      title: 'Flyttet til papirkurv',
      type: 'datetime',
      hidden: true,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      startYear: 'startYear',
      completionYear: 'completionYear',
      buildYear: 'buildYear',
      media: 'coverImage',
      carouselImage: 'carouselMedia.0.asset',
      carouselVideoPoster: 'carouselMedia.0.poster.asset',
    },
    prepare(selection) {
      let year = '';
      if (selection.startYear && selection.completionYear) {
        const s = selection.startYear.toString();
        const e = selection.completionYear.toString();
        if (s === e) {
          year = s;
        } else if (s.length === 4 && e.length === 4 && s.slice(0, 2) === e.slice(0, 2)) {
          year = `${s}–${e.slice(-2)}`;
        } else {
          year = `${s}–${e}`;
        }
      } else if (selection.startYear) {
        year = selection.startYear.toString();
      } else if (selection.completionYear) {
        year = selection.completionYear.toString();
      } else if (selection.buildYear) {
        year = selection.buildYear.toString();
      }
      return {
        title: selection.title || 'Uten tittel',
        subtitle: year,
        media: selection.media || selection.carouselImage || selection.carouselVideoPoster
      };
    }
  },
});
