import { defineField, defineType } from 'sanity';
import LandingFeaturedContentInput from '../components/LandingFeaturedContentInput';
import FilteredReferenceInput from '../components/FilteredReferenceInput';
import LandingMediaOverrideInput from '../components/LandingMediaOverrideInput';
import { BilingualField, TranslateStringInput } from '../components/TranslateInputs';

export default defineType({
  name: 'landingPage',
  title: 'Landing Page',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Tittel',
      type: 'string',
      initialValue: 'Landing Page',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'featuredContent',
      title: 'Forside-innhold (Grid)',
      description:
        'Velg og sorter prosjekter og nyheter som skal vises på forsiden. Layouten genereres automatisk basert på rekkefølge.',
      type: 'array',
      components: { input: LandingFeaturedContentInput },
      of: [
        {
          type: 'object',
          name: 'customFeaturedItem',
          title: 'Sak på forsiden',
          components: { input: LandingMediaOverrideInput },
          fieldsets: [
            {
              name: 'overrideTitleGroup',
              title: 'Overstyr tittel på forsiden (Valgfritt)',
              description:
                'La stå tomt for å bruke sakens originale tittel.',
              options: { columns: 2 },
            },
          ],
          fields: [
            defineField({
              name: 'item',
              title: 'Sak (Prosjekt eller Nyhet)',
              type: 'reference',
              to: [{ type: 'project' }, { type: 'news' }],
              components: { input: FilteredReferenceInput },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'overrideTitle',
              title: 'Norsk',
              type: 'string',
              fieldset: 'overrideTitleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'overrideTitleEn',
              title: 'Engelsk',
              type: 'string',
              fieldset: 'overrideTitleGroup',
              components: { field: BilingualField, input: TranslateStringInput },
            }),
            defineField({
              name: 'disableLink',
              title: 'Deaktiver lenke (ikke klikkbar)',
              description: 'Viser saken på forsiden uten at man kan klikke videre.',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'linkTarget',
              title: 'Lenk til annen side (Valgfritt)',
              description:
                'La stå tomt for standard lenke. Velg et annet prosjekt eller nyhetssak (f.eks. la en nyhetssak på forsiden lenke til en prosjektside).',
              type: 'reference',
              to: [{ type: 'project' }, { type: 'news' }],
              components: { input: FilteredReferenceInput },
              hidden: ({ parent }) => Boolean(parent?.disableLink),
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
              overrideTitle: 'overrideTitle',
              itemType: 'item._type',
              disableLink: 'disableLink',
              linkTargetTitle: 'linkTarget.title',
              overrideMedia: 'overrideImage',
              projectCover: 'item.coverImage',
              newsMedia: 'item.image',
            },
            prepare(selection) {
              const typeLabel =
                selection.itemType === 'news'
                  ? 'Nyhet'
                  : selection.itemType === 'project'
                  ? 'Prosjekt'
                  : 'Valgt sak';
              const customTitle =
                typeof selection.overrideTitle === 'string' && selection.overrideTitle.trim()
                  ? selection.overrideTitle.trim()
                  : null;
              const originalNote =
                customTitle && selection.projectTitle ? ` · ${selection.projectTitle}` : '';
              const hasCustomTarget =
                selection.linkTargetTitle &&
                selection.linkTargetTitle !== selection.projectTitle;
              const extra = selection.disableLink
                ? ' · Ikke klikkbar'
                : hasCustomTarget
                ? ` · Lenker til ${selection.linkTargetTitle}`
                : '';
              return {
                title: customTitle || selection.projectTitle || 'Valgt sak',
                subtitle: `${typeLabel}${originalNote}${extra}`,
                media:
                  selection.overrideMedia || selection.projectCover || selection.newsMedia,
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
        title: 'Landing Page',
        subtitle: 'Forside-innhold (Grid)',
      };
    },
  },
});
