import { defineField, defineType } from 'sanity';
import {
  BilingualField,
  TranslateStringInput,
  TranslateTextInput,
  TranslateBlockInput,
} from '../components/TranslateInputs';
import ArrayTagsAutocompleteInput from '../components/ArrayTagsAutocompleteInput';
import TeamBlockInput from '../components/TeamBlockInput';

export default defineType({
  name: 'studio',
  title: 'Studio',
  type: 'document',
  groups: [
    { name: 'content', title: 'Innhold', default: true },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Tittel',
      type: 'string',
      initialValue: 'Studio',
      readOnly: true,
      hidden: true,
    }),

    // =========================================================
    // 1. SIDEBYGGER (Innhold på /studio)
    // =========================================================
    defineField({
      name: 'contentBlocks',
      title: 'Sidebygger (Innhold på Studio-siden)',
      description:
        'Bygg Studio-siden med tekst, bilder, autoplay-videoer, slideshows, ansatte, tidligere ansatte, jobbsøknader og kontaktblokk. Blokker kan dras opp og ned. Global kontaktinfo redigeres i «Site Settings».',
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
              options: { columns: 2 },
            },
            {
              name: 'textGroup',
              title: 'Tekst',
              options: { columns: 2 },
            },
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
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', blocks: 'text', disabled: 'disabled' },
            prepare(selection: {
              title?: string;
              blocks?: Array<{
                _type?: string;
                children?: Array<{ _type?: string; text?: string }>;
              }>;
              disabled?: boolean;
            }) {
              const block = (selection.blocks || []).find((b) => b._type === 'block');
              const text = block
                ? block.children
                    ?.filter((c) => c._type === 'span')
                    ?.map((c) => c.text || '')
                    ?.join('')
                : '';
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              const baseTitle = selection.title
                ? `Tekst: ${selection.title}`
                : text
                ? `Tekst: ${text.slice(0, 40)}...`
                : 'Tekstblokk';
              return {
                title: `${prefix}${baseTitle}`,
                subtitle: selection.title ? text : '',
              };
            },
          },
        },
        {
          type: 'object',
          name: 'imageBlock',
          title: 'Bildeblokk',
          description: 'Vises i samme bredde som teksten på Studio-siden.',
          fieldsets: [
            {
              name: 'captionGroup',
              title: 'Bildetekst / Caption',
              options: { columns: 2 },
            },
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
              title: 'Bildestørrelse (utgått – følger tekstbredden)',
              type: 'string',
              initialValue: 'medium',
              hidden: true,
              options: {
                list: [
                  { title: '2 kolonner (x-small)', value: 'xsmall' },
                  { title: '4 kolonner', value: 'small' },
                  { title: '6 kolonner', value: 'medium' },
                  { title: '8 kolonner', value: 'large' },
                  { title: 'Fullskjerm', value: 'full' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { media: 'image', caption: 'caption', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Bildeblokk`,
                subtitle: selection.caption || '',
                media: selection.media,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'videoBlock',
          title: 'Videoblokk (Autoplay MP4)',
          description: 'Vises i samme bredde som teksten på Studio-siden.',
          fieldsets: [
            {
              name: 'captionGroup',
              title: 'Videotekst / Caption',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'video',
              title: 'Autoplay Video (MP4)',
              type: 'file',
              description: 'Last opp en MP4-video som spilles automatisk uten lyd.',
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
            defineField({
              name: 'size',
              title: 'Videostørrelse (utgått – følger tekstbredden)',
              type: 'string',
              initialValue: 'medium',
              hidden: true,
              options: {
                list: [
                  { title: '2 kolonner (x-small)', value: 'xsmall' },
                  { title: '4 kolonner', value: 'small' },
                  { title: '6 kolonner', value: 'medium' },
                  { title: '8 kolonner', value: 'large' },
                  { title: 'Fullskjerm', value: 'full' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { caption: 'caption', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}Videoblokk (MP4)`,
                subtitle: selection.caption || '',
              };
            },
          },
        },
        {
          type: 'object',
          name: 'slideshowBlock',
          title: 'Slideshow / Karusell',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Tittel / Overskrift (Valgfri)',
              options: { columns: 2 },
            },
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
                  { title: 'Fullskjerm', value: 'full' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'images',
              title: 'Bilder i karusellen',
              type: 'array',
              of: [
                {
                  type: 'image',
                  options: { hotspot: true },
                  fieldsets: [
                    {
                      name: 'captionGroup',
                      title: 'Bildetekst / Caption',
                      options: { columns: 2 },
                    },
                  ],
                  fields: [
                    defineField({
                      name: 'alt',
                      title: 'Alternativ tekst (SEO og tilgjengelighet)',
                      type: 'string',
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
                },
              ],
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', images: 'images', size: 'size', disabled: 'disabled' },
            prepare(selection) {
              const count = selection.images ? selection.images.length : 0;
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title ? `Slideshow: ${selection.title}` : `Slideshow (${count} bilder)`}`,
                subtitle: `Størrelse: ${selection.size || 'medium'}`,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'teamBlock',
          title: 'Ansatte / People (Navneliste)',
          components: { input: TeamBlockInput },
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Seksjonstittel',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              initialValue: 'Ansatte',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              initialValue: 'People',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'items',
              title: 'Ansatte',
              description: 'Velg navn fra listen eller skriv nytt navn og trykk Enter (vises i rekkefølgen under).',
              type: 'array',
              of: [{ type: 'string' }],
              components: { input: ArrayTagsAutocompleteInput },
            }),
            defineField({
              name: 'memberEmails',
              title: 'E-post til ansatte (Valgfritt)',
              description: 'Legg inn e-postadresse for ansatte som skal ha synlig e-post på Studio-siden. Navnet må matche navnet i Ansatte-listen over. Står feltet tomt, vises ingen e-post.',
              type: 'array',
              of: [
                {
                  type: 'object',
                  name: 'memberEmail',
                  title: 'Ansatt e-post',
                  fields: [
                    defineField({
                      name: 'name',
                      title: 'Navn',
                      type: 'string',
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: 'email',
                      title: 'E-post',
                      type: 'string',
                      validation: (Rule) => Rule.email().error('Oppgi en gyldig e-postadresse'),
                    }),
                  ],
                  preview: {
                    select: { title: 'name', subtitle: 'email' },
                  },
                },
              ],
            }),
            defineField({
              name: 'members',
              title: 'Medlemmer (Utgått – flyttet til Ansatte)',
              type: 'array',
              hidden: true,
              of: [
                {
                  type: 'object',
                  fields: [defineField({ name: 'name', title: 'Navn', type: 'string' })],
                  preview: {
                    select: { title: 'name' },
                  },
                },
              ],
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', items: 'items', members: 'members', disabled: 'disabled' },
            prepare(selection) {
              const count = (selection.items?.length || 0) + (selection.members?.length || 0);
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title || 'Ansatte'}`,
                subtitle: `${count} navn`,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'peopleListBlock',
          title: 'Tidligere ansatte / Navneliste',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Seksjonstittel',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              initialValue: 'Tidligere ansatte',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              initialValue: 'Former Employees',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'items',
              title: 'Navn',
              description: 'Velg navn fra listen eller skriv nytt navn og trykk Enter (vises i rekkefølgen under).',
              type: 'array',
              of: [{ type: 'string' }],
              components: { input: ArrayTagsAutocompleteInput },
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', items: 'items', disabled: 'disabled' },
            prepare(selection) {
              const count = selection.items ? selection.items.length : 0;
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title || 'Tidligere ansatte'}`,
                subtitle: `${count} navn`,
              };
            },
          },
        },
        {
          type: 'object',
          name: 'applicationsBlock',
          title: 'Jobbsøknader / Applications',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Tittel',
              options: { columns: 2 },
            },
            {
              name: 'textGroup',
              title: 'Informasjonstekst om søknader',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              initialValue: 'Søknader',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              initialValue: 'Applications',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'text',
              title: 'Norsk',
              type: 'text',
              rows: 3,
              fieldset: 'textGroup',
              components: { field: BilingualField, input: TranslateTextInput },
            }),
            defineField({
              name: 'textEn',
              title: 'Engelsk',
              type: 'text',
              rows: 3,
              fieldset: 'textGroup',
              components: { field: BilingualField, input: TranslateTextInput },
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', text: 'text', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title || 'Søknader'}`,
                subtitle: selection.text ? selection.text.slice(0, 40) + '...' : '',
              };
            },
          },
        },
        {
          type: 'object',
          name: 'contactBlock',
          title: 'Kontaktinformasjon / Contact',
          description:
            'Henter automatisk kontaktinfo fra «Site Settings». Bruk feltene under kun hvis du vil overstyre noe spesielt på Studio-siden.',
          fieldsets: [
            {
              name: 'titleGroup',
              title: 'Seksjonstittel',
              options: { columns: 2 },
            },
            {
              name: 'overrideGroup',
              title: 'Overstyr global kontaktinfo (Valgfritt)',
              description: 'La stå tomt for å hente automatisk fra Site Settings.',
              options: { collapsible: true, collapsed: true },
            },
          ],
          fields: [
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              initialValue: 'Kontakt',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              initialValue: 'Contact',
              fieldset: 'titleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'studioName',
              title: 'Studionavn',
              type: 'string',
              fieldset: 'overrideGroup',
            }),
            defineField({
              name: 'address',
              title: 'Adresse',
              type: 'text',
              rows: 3,
              fieldset: 'overrideGroup',
            }),
            defineField({
              name: 'email',
              title: 'E-post',
              type: 'string',
              fieldset: 'overrideGroup',
              validation: (Rule) =>
                Rule.custom((val) => {
                  if (!val) return true;
                  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
                    ? true
                    : 'Oppgi en gyldig e-postadresse';
                }),
            }),
            defineField({
              name: 'phone',
              title: 'Telefon',
              type: 'string',
              fieldset: 'overrideGroup',
            }),
            defineField({
              name: 'instagram',
              title: 'Instagram URL',
              type: 'url',
              fieldset: 'overrideGroup',
              validation: (Rule) => Rule.uri({ scheme: ['https', 'http'] }),
            }),
            defineField({
              name: 'disabled',
              title: 'Deaktiver denne blokken',
              description: 'Huk av for å skjule blokken fra Studio-siden uten å slette den.',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'title', email: 'email', disabled: 'disabled' },
            prepare(selection) {
              const prefix = selection.disabled ? '🚫 [Deaktivert] ' : '';
              return {
                title: `${prefix}${selection.title || 'Kontakt'}`,
                subtitle: selection.email || 'Henter fra Site Settings',
              };
            },
          },
        },
      ],
    }),

    // =========================================================
    // 2. SEO & DELING (Kun for /studio)
    // =========================================================
    defineField({
      name: 'seo',
      title: 'SEO & Deling (Studio-siden)',
      type: 'seo',
      group: 'seo',
    }),

    // =========================================================
    // UTGÅTTE SKJULTE FELT (flyttet til Site Settings, beholdes som reserve)
    // =========================================================
    defineField({
      name: 'studioName',
      title: 'Studionavn (flyttet til Site Settings)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'address',
      title: 'Adresse (flyttet til Site Settings)',
      type: 'text',
      rows: 3,
      hidden: true,
    }),
    defineField({
      name: 'orgNumber',
      title: 'Organisasjonsnummer (flyttet til Site Settings)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'contactEmail',
      title: 'E-post (flyttet til Site Settings)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'contactPhone',
      title: 'Telefon (flyttet til Site Settings)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram URL (flyttet til Site Settings)',
      type: 'url',
      hidden: true,
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Studio',
        subtitle: 'Innhold & SEO for Studio-siden',
      };
    },
  },
});
