import { defineField, defineType } from 'sanity';
import { BilingualField, TranslateStringInput, TranslateTextInput } from '../components/TranslateInputs';
import { SeoObjectInput } from '../components/SeoGuide';

export const seoType = defineType({
  name: 'seo',
  title: 'SEO & Deling (Valgfritt)',
  type: 'object',
  components: {
    input: SeoObjectInput,
  },
  fieldsets: [
    {
      name: 'titleGroup',
      title: 'SEO-tittel (anbefalt 50–60 tegn)',
      description: 'Overstyrer standard <title> i Google og nettleserfanen. La stå tomt for automatisk tittel.',
      options: { columns: 2 },
    },
    {
      name: 'descriptionGroup',
      title: 'Metabeskrivelse (anbefalt 140–155 tegn)',
      description: 'Overstyrer standard beskrivelse i søkeresultater. La stå tomt for automatisk utdrag.',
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
      validation: (Rule) =>
        Rule.max(70).warning('Hold SEO-tittelen under 60–70 tegn for best visning i Google.'),
    }),
    defineField({
      name: 'titleEn',
      title: 'Engelsk',
      type: 'string',
      fieldset: 'titleGroup',
      components: { field: BilingualField, input: TranslateStringInput },
      validation: (Rule) =>
        Rule.max(70).warning('Hold SEO-tittelen under 60–70 tegn for best visning i Google.'),
    }),
    defineField({
      name: 'description',
      title: 'Norsk',
      type: 'text',
      rows: 3,
      fieldset: 'descriptionGroup',
      components: { field: BilingualField, input: TranslateTextInput },
      validation: (Rule) =>
        Rule.max(165).warning('Hold metabeskrivelsen under 155–160 tegn for best visning i Google.'),
    }),
    defineField({
      name: 'descriptionEn',
      title: 'Engelsk',
      type: 'text',
      rows: 3,
      fieldset: 'descriptionGroup',
      components: { field: BilingualField, input: TranslateTextInput },
      validation: (Rule) =>
        Rule.max(165).warning('Hold metabeskrivelsen under 155–160 tegn for best visning i Google.'),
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
          title: 'Alternativ tekst (SEO og tilgjengelighet)',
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
