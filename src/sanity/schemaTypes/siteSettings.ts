import { defineField, defineType } from 'sanity';
import SiteSettingsDocumentInput from '../components/SiteSettingsDocumentInput';
import { SiteSettingsSeoTopField } from '../components/SeoGuide';

export default defineType({
  name: 'siteSettings',
  title: 'Site Settings',
  type: 'document',
  components: {
    input: SiteSettingsDocumentInput,
  },
  groups: [
    { name: 'contact', title: 'Kontakt & Lenker', default: true },
    { name: 'translations', title: 'Oversettelser' },
    { name: 'seo', title: 'SEO & Deling' },
  ],
  fieldsets: [
    {
      name: 'companyGroup',
      title: 'Selskap',
      description: 'Grunndata som brukes i bunntekst, Studio-siden, kolofon (Imprint) og strukturerte søkedata.',
      options: { columns: 2 },
    },
    {
      name: 'contactGroup',
      title: 'Kontaktinformasjon',
      options: { columns: 2 },
    },
    {
      name: 'socialGroup',
      title: 'Sosiale medier & Lenker',
      description: 'Vises i bunnteksten og brukes i søkemotor-verifisering (Schema.org). La et felt stå tomt for å skjule lenken.',
    },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Tittel',
      type: 'string',
      initialValue: 'Site Settings',
      readOnly: true,
      hidden: true,
    }),

    // =========================================================
    // 1. KONTAKT & LENKER
    // =========================================================
    defineField({
      name: 'studioName',
      title: 'Studionavn',
      type: 'string',
      placeholder: 'Studio Tenev',
      fieldset: 'companyGroup',
      group: 'contact',
    }),
    defineField({
      name: 'orgNumber',
      title: 'Organisasjonsnummer',
      placeholder: '932 534 134 MVA',
      type: 'string',
      fieldset: 'companyGroup',
      group: 'contact',
    }),
    defineField({
      name: 'address',
      title: 'Forretningsadresse',
      description: 'Bruk linjeskift mellom gateadresse og poststed (f.eks. Strandgaten 86 ↵ 5004 Bergen).',
      placeholder: 'Strandgaten 86\n5004 Bergen',
      type: 'text',
      rows: 3,
      group: 'contact',
    }),
    defineField({
      name: 'contactEmail',
      title: 'E-post',
      placeholder: 'hello@studiotenev.com',
      type: 'string',
      fieldset: 'contactGroup',
      group: 'contact',
      validation: (Rule) =>
        Rule.custom((val) => {
          if (!val) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
            ? true
            : 'Oppgi en gyldig e-postadresse';
        }),
    }),
    defineField({
      name: 'contactPhone',
      title: 'Telefon',
      placeholder: '+47 950 40 910',
      type: 'string',
      fieldset: 'contactGroup',
      group: 'contact',
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram',
      placeholder: 'https://www.instagram.com/studiotenev',
      type: 'url',
      fieldset: 'socialGroup',
      group: 'contact',
      validation: (Rule) => Rule.uri({ scheme: ['https', 'http'] }),
    }),
    defineField({
      name: 'linkedin',
      title: 'LinkedIn',
      placeholder: 'https://no.linkedin.com/company/studio-tenev',
      type: 'url',
      fieldset: 'socialGroup',
      group: 'contact',
      validation: (Rule) => Rule.uri({ scheme: ['https', 'http'] }),
    }),
    defineField({
      name: 'spotify',
      title: 'Spotify',
      placeholder: 'https://open.spotify.com/playlist/...',
      type: 'url',
      fieldset: 'socialGroup',
      group: 'contact',
      validation: (Rule) => Rule.uri({ scheme: ['https', 'http'] }),
    }),

    // =========================================================
    // 2. OVERSETTELSER
    // =========================================================
    defineField({
      name: 'tagTranslations',
      title: 'Tag-oversettelser (Underkategorier)',
      description: 'Legg til eller overstyr oversettelser fra norsk til engelsk for tags og underkategorier. Gjelder automatisk for alle prosjekter på siden.',
      type: 'array',
      group: 'translations',
      of: [
        {
          type: 'object',
          name: 'tagPair',
          title: 'Oversettelse',
          options: { columns: 2 },
          fields: [
            defineField({
              name: 'no',
              title: 'Norsk tag',
              placeholder: 'f.eks. Tilbygg',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'en',
              title: 'Engelsk oversettelse',
              placeholder: 'f.eks. Extension',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: {
              title: 'no',
              subtitle: 'en',
            },
            prepare({ title, subtitle }) {
              return {
                title: title || 'Uten navn',
                subtitle: subtitle ? `→ ${subtitle}` : 'Mangler engelsk',
              };
            },
          },
        },
      ],
    }),

    // =========================================================
    // 3. SEO & DELING
    // =========================================================
    defineField({
      name: 'defaultOgImage',
      title: 'Standard delingsbilde (Open Graph, 1200×630)',
      description: 'Brukes når forsiden, Work, Studio, Tjenester eller Kontakt deles i søk og sosiale medier. Faller automatisk tilbake på første forsidebilde hvis tomt.',
      type: 'image',
      group: 'seo',
      components: {
        field: SiteSettingsSeoTopField,
      },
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
      name: 'seo',
      title: 'Forside SEO-overstyring',
      type: 'seo',
      group: 'seo',
    }),

    // =========================================================
    // UTGÅTTE SKJULTE FELT (beholdes for bakoverkompatibilitet)
    // =========================================================
    defineField({
      name: 'featuredContent',
      title: 'Forside-innhold (flyttet til Landing Page)',
      description: 'Flyttet til hovedmenyen «Landing Page». Beholdes skjult som reserve for eksisterende data.',
      type: 'array',
      hidden: true,
      of: [
        {
          type: 'reference',
          title: 'Prosjekt eller Nyhet (standard)',
          to: [{ type: 'project' }, { type: 'news' }],
        },
        {
          type: 'object',
          name: 'customFeaturedItem',
          title: 'Sak med overstyrt bilde/video',
          fields: [
            defineField({
              name: 'item',
              title: 'Sak (Prosjekt eller Nyhet)',
              type: 'reference',
              to: [{ type: 'project' }, { type: 'news' }],
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'overrideImage',
              title: 'Overstyr bilde på landingssiden (Valgfritt)',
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
              name: 'overrideVideo',
              title: 'Overstyr med videosnutt (Valgfri MP4)',
              description: 'Spilles av i loop uten lyd i gridet.',
              type: 'file',
              options: { accept: 'video/mp4' },
            }),
          ],
          preview: {
            select: {
              projectTitle: 'item.title',
              overrideMedia: 'overrideImage',
              projectCover: 'item.coverImage',
              newsMedia: 'item.image',
            },
            prepare(selection) {
              return {
                title: selection.projectTitle || 'Valgt sak',
                subtitle: 'Spesialtilpasset visning for forsiden',
                media: selection.overrideMedia || selection.projectCover || selection.newsMedia,
              };
            },
          },
        },
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Site Settings',
        subtitle: 'Kontakt, lenker, oversettelser & SEO',
      };
    },
  },
});
