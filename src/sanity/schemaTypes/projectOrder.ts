import { defineType, defineField } from 'sanity';

/**
 * Lagrer fast manuell rekkefølge for prosjektlisten («Work») i Sanity Studio.
 * Ved å lagre rekkefølgen i et eget dokument unngår vi å oppdatere `_updatedAt`
 * eller endre utkast-status på enkeltprosjekter når listen omorganiseres.
 */
export const projectOrderType = defineType({
  name: 'projectOrder',
  title: 'Prosjektrekkefølge',
  type: 'document',
  fields: [
    defineField({
      name: 'orderedIds',
      title: 'Sorterte prosjekt-IDer',
      type: 'array',
      of: [{ type: 'string' }],
    }),
  ],
});
