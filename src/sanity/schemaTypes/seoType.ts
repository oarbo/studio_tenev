import { defineField, defineType } from 'sanity';

export const seoType = defineType({
  name: 'seo',
  title: 'SEO & Deling (Valgfritt)',
  type: 'object',
  options: {
    collapsible: true,
    collapsed: true,
  },
  fields: [
    defineField({
      name: 'title',
      title: 'SEO-tittel (Norsk)',
      description: 'Overstyrer standard <title> på norsk (anbefalt 50–60 tegn).',
      type: 'string',
      validation: (Rule) => Rule.max(70).warning('Hold SEO-tittelen under 60–70 tegn for best visning i Google.'),
    }),
    defineField({
      name: 'titleEn',
      title: 'SEO Title (English)',
      description: 'Overrides default English <title> (recommended 50–60 chars).',
      type: 'string',
      validation: (Rule) => Rule.max(70).warning('Keep SEO title under 60–70 characters.'),
    }),
    defineField({
      name: 'description',
      title: 'Metabeskrivelse (Norsk)',
      description: 'Overstyrer standard meta description på norsk (anbefalt 140–155 tegn).',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.max(165).warning('Hold metabeskrivelsen under 155–160 tegn.'),
    }),
    defineField({
      name: 'descriptionEn',
      title: 'Meta Description (English)',
      description: 'Overrides default English meta description (recommended 140–155 chars).',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.max(165).warning('Keep meta description under 155–160 characters.'),
    }),
    defineField({
      name: 'ogImage',
      title: 'Delingsbilde (Open Graph, 1200×630)',
      description: 'Valgfritt eget bilde for deling på sosiale medier og Google.',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternativ tekst',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'noIndex',
      title: 'Skjul fra Google (noindex)',
      description: 'Huk av kun dersom denne siden ikke skal indekseres av søkemotorer.',
      type: 'boolean',
      initialValue: false,
    }),
  ],
});
