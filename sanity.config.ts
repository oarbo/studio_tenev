'use client'

/**
 * This configuration is used to for the Sanity Studio that’s mounted on the `/app/studio/[[...tool]]/page.tsx` route
 */

import {visionTool} from '@sanity/vision'
import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'

// Go to https://www.sanity.io/docs/api-versioning to learn how API versioning works
import {apiVersion, dataset, projectId} from './src/sanity/env'
import {schema} from './src/sanity/schemaTypes'
import {structure} from './src/sanity/structure'
import StudioFormInput from './src/sanity/components/StudioFormInput'
import {
  resolveTrashDocumentActions,
  resolveTrashDocumentBadges,
} from './src/sanity/actions/trashActions'
import {resolvePreviewDocumentActions} from './src/sanity/actions/openTestSiteAction'

export default defineConfig({
  basePath: '/admin',
  projectId,
  dataset,
  // Add and edit the content schema in the './sanity/schemaTypes' folder
  schema,
  document: {
    actions: (prev, context) =>
      resolvePreviewDocumentActions(resolveTrashDocumentActions(prev, context), context),
    badges: resolveTrashDocumentBadges,
  },
  form: {
    components: {
      input: StudioFormInput,
    },
  },
  plugins: [
    structureTool({structure}),
    // Vision is for querying with GROQ from inside the Studio
    // https://www.sanity.io/docs/the-vision-plugin
    visionTool({defaultApiVersion: apiVersion}),
  ],
})
