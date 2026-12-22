import { defineField, defineType } from 'sanity';
import {
  BilingualField,
  TranslateStringInput,
  TranslateTextInput,
} from '../components/TranslateInputs';

export const servicesPageType = defineType({
  name: 'servicesPage',
  title: 'Services',
  type: 'document',
  fieldsets: [
    {
      name: 'headingGroup',
      title: 'Sidetittel',
      options: { columns: 2 },
    },
    {
      name: 'introGroup',
      title: 'Innledning',
      description: 'Bruk tom linje (to linjeskift) mellom avsnitt. Står feltet tomt, brukes standardteksten på nettsiden.',
      options: { columns: 2 },
    },
    {
      name: 'ctaGroup',
      title: 'Avsluttende lenke (valgfri)',
      description: 'Valgfri overstyring av lenketeksten nederst på siden (peker til kontaktsiden).',
      options: { columns: 2 },
    },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Dokumenttittel',
      type: 'string',
      initialValue: 'Services',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'headingNo',
      title: 'Norsk',
      type: 'string',
      placeholder: 'Tjenester',
      fieldset: 'headingGroup',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'headingEn',
      title: 'Engelsk',
      type: 'string',
      placeholder: 'Services',
      fieldset: 'headingGroup',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'introNo',
      title: 'Norsk',
      type: 'text',
      rows: 6,
      fieldset: 'introGroup',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'introEn',
      title: 'Engelsk',
      type: 'text',
      rows: 6,
      fieldset: 'introGroup',
      components: { field: BilingualField, input: TranslateTextInput },
    }),
    defineField({
      name: 'phases',
      title: 'Tjenestefaser',
      description: 'Dra og slipp for å endre rekkefølgen. Hvis listen er tom, vises standardfasene (01–10).',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'servicePhase',
          title: 'Tjenestefase',
          fieldsets: [
            {
              name: 'phaseTitleGroup',
              title: 'Tittel',
              options: { columns: 2 },
            },
            {
              name: 'phaseDescGroup',
              title: 'Beskrivelse',
              description: 'Bruk tom linje (to linjeskift) mellom avsnitt.',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'id',
              title: 'Anker-ID (valgfri)',
              description: 'Brukes i lenker som /tjenester#byggesoknad. Kan stå tom.',
              type: 'string',
              placeholder: 'byggesoknad',
            }),
            defineField({
              name: 'title',
              title: 'Norsk',
              type: 'string',
              fieldset: 'phaseTitleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'titleEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'phaseTitleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'description',
              title: 'Norsk',
              type: 'text',
              rows: 6,
              fieldset: 'phaseDescGroup',
              components: { field: BilingualField, input: TranslateTextInput },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'descriptionEn',
              title: 'Engelsk',
              type: 'text',
              rows: 6,
              fieldset: 'phaseDescGroup',
              components: { field: BilingualField, input: TranslateTextInput },
            }),
          ],
          preview: {
            select: {
              title: 'title',
              subtitle: 'titleEn',
            },
          },
        },
      ],
    }),
    defineField({
      name: 'ctaLabelNo',
      title: 'Norsk',
      type: 'string',
      placeholder: 'Book uforpliktende befaring',
      fieldset: 'ctaGroup',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
    defineField({
      name: 'ctaLabelEn',
      title: 'Engelsk',
      type: 'string',
      placeholder: 'Book a consultation',
      fieldset: 'ctaGroup',
      components: { field: BilingualField, input: TranslateStringInput },
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Services',
        subtitle: 'Tjenester & faser',
      };
    },
  },
});

export default servicesPageType;
