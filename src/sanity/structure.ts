import { createElement } from 'react';
import type { StructureResolver } from 'sanity/structure';
import OrderableProjectList from './components/OrderableProjectList';
import SanityPreviewPane from './components/SanityPreviewPane';

// Tannhjulikon for Site Settings (standard 1em SVG som matcher Sanity UI)
const SettingsGearIcon = () =>
  createElement(
    'svg',
    {
      width: '1em',
      height: '1em',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.75,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    createElement('circle', { cx: 12, cy: 12, r: 3 }),
    createElement('path', {
      d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    })
  );

// Papirkurv-ikon (standard 1em SVG som matcher Sanity UI)
const TrashBinIcon = () =>
  createElement(
    'svg',
    {
      width: '1em',
      height: '1em',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.75,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    createElement('polyline', { points: '3 6 5 6 21 6' }),
    createElement('path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }),
    createElement('path', { d: 'M10 11v6' }),
    createElement('path', { d: 'M14 11v6' }),
    createElement('path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' })
  );

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.listItem()
        .id('siteSettings')
        .title('Site Settings')
        .icon(SettingsGearIcon)
        .child(S.editor().schemaType('siteSettings').documentId('siteSettings')),
      S.divider(),
      S.listItem()
        .id('landingPage')
        .title('Landing Page')
        .child(
          S.editor()
            .schemaType('landingPage')
            .documentId('landingPage')
            .views([
              S.view.form().title('Rediger'),
              S.view.component(SanityPreviewPane).title('Forhåndsvis'),
            ])
        ),
      S.listItem()
        .id('project')
        .title('Work')
        .schemaType('project')
        .child(
          S.component(OrderableProjectList)
            .id('project-orderable-list')
            .title('')
            .child((documentId) =>
              S.document()
                .schemaType('project')
                .documentId(documentId)
                .views([
                  S.view.form().title('Rediger'),
                  S.view.component(SanityPreviewPane).title('Forhåndsvis'),
                ])
            )
        ),
      S.listItem()
        .id('studio')
        .title('Studio')
        .child(
          S.editor()
            .schemaType('studio')
            .documentId('studio')
            .views([
              S.view.form().title('Rediger'),
              S.view.component(SanityPreviewPane).title('Forhåndsvis'),
            ])
        ),
      S.listItem()
        .id('news')
        .title('News')
        .schemaType('news')
        .child(
          S.documentTypeList('news')
            .title('News')
            .filter('_type == "news" && trashed != true')
            .child((documentId) =>
              S.document()
                .schemaType('news')
                .documentId(documentId)
                .views([
                  S.view.form().title('Rediger'),
                  S.view.component(SanityPreviewPane).title('Forhåndsvis'),
                ])
            )
        ),
      ...S.documentTypeListItems().filter(
        (listItem) =>
          !['siteSettings', 'landingPage', 'project', 'projectOrder', 'studio', 'news'].includes(
            listItem.getId() as string
          )
      ),
      S.divider(),
      S.listItem()
        .id('trash')
        .title('Papirkurv')
        .icon(TrashBinIcon)
        .child(
          S.documentList()
            .id('trashList')
            .title('Papirkurv')
            .filter('(_type == "project" || _type == "news") && trashed == true')
            .defaultOrdering([{ field: 'trashedAt', direction: 'desc' }])
            .canHandleIntent((intent) => intent !== 'create')
        ),
    ]);
