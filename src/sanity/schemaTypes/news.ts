import { defineType, defineField } from 'sanity';
import { BilingualField, TranslateStringInput, TranslateTextInput } from '../components/TranslateInputs';

export const newsType = defineType({
  name: 'news',
  title: 'News',
  type: 'document',
  fieldsets: [
    {
      name: 'metaGroup',
      title: 'Dato & Kategori',
      options: { columns: 2 },
    },
    {
      name: 'titleGroup',
      title: 'Tittel',
      options: { columns: 2 },
    },
    {
      name: 'summaryGroup',
      title: 'Sammendrag',
      options: { columns: 2 },
    },
    {
      name: 'landingMediaGroup',
      title: 'Alternativ forside-visning (Forside-grid, valgfritt)',
      options: { columns: 2, collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      name: 'date',
      title: 'Dato',
      type: 'datetime',
      fieldset: 'metaGroup',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'tag',
      title: 'Kategori / Tag',
      type: 'string',
      fieldset: 'metaGroup',
      options: {
        list: [
          { title: 'Nyhet', value: 'Nyhet' },
          { title: 'Pris', value: 'Pris' },
          { title: 'Foredrag', value: 'Foredrag' },
          { title: 'Publikasjon', value: 'Publikasjon' },
          { title: 'Podcast', value: 'Podcast' },
          { title: 'Utstilling', value: 'Utstilling' },
          { title: 'Video', value: 'Video' },
        ],
        layout: 'dropdown',
      },
    }),
    defineField({
      name: 'title',
      title: 'Norsk',
      type: 'string',
      fieldset: 'titleGroup',
      components: { field: BilingualField, input: TranslateStringInput },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'titleEn',
      title: 'Engelsk',
      type: 'string',
      fieldset: 'titleGroup',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'summary',
      title: 'Norsk',
      type: 'text',
      rows: 4,
      fieldset: 'summaryGroup',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'summaryEn',
      title: 'Engelsk',
      type: 'text',
      rows: 4,
      fieldset: 'summaryGroup',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'link',
      title: 'Ekstern lenke (Valgfri)',
      description: 'Lenke til artikkel, prisutdeling, foredrag eller ekstern nettside.',
      placeholder: 'https://...',
      type: 'url',
      validation: (Rule) =>
        Rule.uri({ scheme: ['https', 'http'], allowRelative: true }),
    }),
    defineField({
      name: 'relatedProjects',
      title: 'Tilknyttede prosjekter',
      description:
        'Koble denne nyhetssaken til prosjekt(er). Nyheten vises automatisk rett under brødteksten på prosjektsiden (eller der «Nyhetsliste / Presse» er plassert i Sidebyggeren).',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'project' }] }],
    }),
    defineField({
      name: 'image',
      title: 'Hovedbilde',
      type: 'image',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'landingImage',
      title: 'Forsidebilde',
      description: 'Brukes i forside-gridet i stedet for hovedbildet hvis valgt.',
      type: 'image',
      fieldset: 'landingMediaGroup',
      options: {
        hotspot: true,
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'autoplayVideo',
      title: 'Forsidevideo (MP4)',
      type: 'file',
      description: 'Kort, lydløs video som spilles automatisk i forside-gridet.',
      fieldset: 'landingMediaGroup',
      options: {
        accept: 'video/mp4',
      },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
          type: 'string',
        }),
      ],
    }),

    // =========================================================
    // UTGÅTTE SKJULTE FELT (beholdes for bakoverkompatibilitet)
    // =========================================================
    defineField({
      name: 'category',
      title: 'Type (Utgått – bruk Kategori / Tag)',
      type: 'string',
      hidden: true,
      options: {
        list: [
          { title: 'Nyheter', value: 'Nyheter' },
          { title: 'Presse', value: 'Presse' },
          { title: 'Publikasjon', value: 'Publikasjon' },
          { title: 'Pris', value: 'Pris' },
          { title: 'Podcast', value: 'Podcast' },
        ],
      },
    }),
    defineField({
      name: 'source',
      title: 'Hvem (Utgått)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'medium',
      title: 'Hva (Utgått)',
      type: 'string',
      hidden: true,
    }),
    defineField({
      name: 'project',
      title: 'Navn / Prosjekt (Utgått – bruk Tilknyttede prosjekter)',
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
      date: 'date',
      tag: 'tag',
      source: 'source',
      media: 'image',
    },
    prepare(selection) {
      const year = selection.date ? new Date(selection.date).getFullYear() : '';
      const subtitle = [year, selection.tag, selection.source].filter(Boolean).join(' · ');
      return {
        title: selection.title || 'Uten tittel',
        subtitle: subtitle || selection.date,
        media: selection.media,
      };
    },
  },
});
