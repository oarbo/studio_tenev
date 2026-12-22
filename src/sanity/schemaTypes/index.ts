import { type SchemaTypeDefinition } from 'sanity';
import { projectType } from './project';
import { newsType } from './news';
import studio from './studio';
import siteSettings from './siteSettings';
import landingPage from './landingPage';
import { seoType } from './seoType';
import { projectOrderType } from './projectOrder';
import { servicesPageType } from './servicesPage';
import { imprintPageType } from './imprintPage';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    seoType,
    landingPage,
    projectType,
    newsType,
    studio,
    servicesPageType,
    siteSettings,
    imprintPageType,
    projectOrderType,
  ],
};
