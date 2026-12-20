import { defineField, defineType } from 'sanity';
import LandingFeaturedContentInput from '../components/LandingFeaturedContentInput';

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
