import { type SchemaTypeDefinition } from 'sanity';
import { projectType } from './project';
import { newsType } from './news';
import studio from './studio';
import siteSettings from './siteSettings';
import { seoType } from './seoType';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [seoType, projectType, newsType, studio, siteSettings],
};
