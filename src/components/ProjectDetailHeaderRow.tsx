'use client';

import React from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography, formatYearRange } from '@/utils/typography';
import { formatTeamList } from '@/utils/format';
import { formatProjectLocation } from '@/utils/locationTranslations';
import { getProjectTags } from './ProjectList';

export interface ProjectDetailHeaderRowProps {
  project: {
    _id?: string;
    title: string;
    titleEn?: string;
    startYear?: number;
    completionYear?: number;
    buildYear?: number | string;
    type?: string | string[];
    use?: string | string[];
    status?: string;
    statusEn?: string;
    size?: { value: number; unit: string };
    location?: string;
    country?: string;
    client?: string;
    contractor?: string;
    photographer?: string;
    renderingFirm?: string;
    role?: string;
    roleEn?: string;
    team?: string[] | string;
  };
}

interface MetadataRow {
  key: string;
  label: string;
  valueNode: React.ReactNode;
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
}

export default function ProjectDetailHeaderRow({ project }: ProjectDetailHeaderRowProps) {
  const { locale, t, translateStatus, translateTag } = useLanguage();
  const lang = locale === 'en' ? 'en-GB' : 'nb';

  const displayTitle = locale === 'en' && project.titleEn ? project.titleEn : project.title;
  const displayStatus =
    locale === 'en' && project.statusEn
      ? translateStatus(project.statusEn)
      : translateStatus(project.status);
  const dateStr = formatYearRange(project.startYear, project.completionYear, project.buildYear);
  const projectTags = getProjectTags({ type: project.type, use: project.use });
  const teamFormatted = formatTeamList(project.team);
  const locationStr = formatProjectLocation(project.location, project.country, locale);
  const locationParts = locationStr
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const mobileLocationStr =
    locationParts.length >= 3
      ? `${locationParts[0]}, ${locationParts[locationParts.length - 1]}`
      : locationStr;
  const clientStr = project.client?.trim() || '';
  const contractorStr = project.contractor?.trim() || '';
  const photographerStr = project.photographer?.trim() || '';
  const renderingStr = project.renderingFirm?.trim() || '';
  const roleStr =
    (locale === 'en' ? project.roleEn?.trim() || project.role?.trim() : project.role?.trim()) ||
    '';

  const sizeStr = project.size?.value
    ? `${project.size.value}\u00A0${(project.size.unit || 'm²').trim()}`
    : '';

  // Alle etablerte metadatafelt i fast redaksjonell rekkefølge (tomme felt skjules).
  // På desktop (≥ 1280px) vises prosjekttittelen midtstilt i toppmenyen, så Navn-raden skjules der.
  const rows: MetadataRow[] = [
    ...(displayTitle?.trim()
      ? [
          {
            key: 'name',
            label: t('name'),
            valueNode: renderTypography(displayTitle, lang),
            hideOnDesktop: true,
          },
        ]
      : []),
    ...(locationStr
      ? [
          {
            key: 'location',
            label: t('location'),
            valueNode:
              mobileLocationStr !== locationStr ? (
                <>
                  <span className="md:hidden">{renderTypography(mobileLocationStr, lang)}</span>
                  <span className="hidden md:inline">{renderTypography(locationStr, lang)}</span>
                </>
              ) : (
                renderTypography(locationStr, lang)
              ),
          },
        ]
      : []),
    ...(projectTags.length > 0
      ? [
          {
            key: 'type',
            label: t('type'),
            valueNode: renderTypography(
              projectTags.map((tag) => translateTag(tag)).join(', '),
              lang
            ),
          },
        ]
      : []),
    ...(roleStr
      ? [
          {
            key: 'role',
            label: t('role'),
            valueNode: renderTypography(roleStr, lang),
          },
        ]
      : []),
    ...(teamFormatted
      ? [
          {
            key: 'team',
            label: t('team'),
            valueNode: renderTypography(teamFormatted, lang),
          },
        ]
      : []),
    ...(clientStr
      ? [
          {
            key: 'client',
            label: t('client'),
            valueNode: renderTypography(clientStr, lang),
          },
        ]
      : []),
    ...(sizeStr
      ? [
          {
            key: 'size',
            label: t('size'),
            valueNode: <span className="tabular-nums">{sizeStr}</span>,
          },
        ]
      : []),
    ...(dateStr
      ? [
          {
            key: 'year',
            label: t('year'),
            valueNode: <span className="tabular-nums">{dateStr}</span>,
          },
        ]
      : []),
    ...(displayStatus?.trim()
      ? [
          {
            key: 'status',
            label: t('status'),
            valueNode: displayStatus.trim(),
          },
        ]
      : []),
    ...(contractorStr
      ? [
          {
            key: 'contractor',
            label: t('contractor'),
            valueNode: renderTypography(contractorStr, lang),
          },
        ]
      : []),
    ...(photographerStr
      ? [
          {
            key: 'photographer',
            label: t('photographer'),
            valueNode: renderTypography(photographerStr, lang),
          },
        ]
      : []),
    ...(renderingStr
      ? [
          {
            key: 'rendering',
            label: t('rendering'),
            valueNode: renderTypography(renderingStr, lang),
          },
        ]
      : []),
  ];

  if (rows.length === 0) return null;

  const firstRowHiddenOnDesktop = Boolean(rows[0]?.hideOnDesktop);

  return (
    <div className="w-full px-side-padding text-[1.125rem] md:text-[1rem] leading-tight text-black">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-fm-1">
        <div className="md:col-span-12 xl:col-start-3 xl:col-span-8">
          <div className="text-measure">
            <dl className="w-full font-normal">
              {rows.map((row, idx) => {
                const borderClass =
                  idx === 0
                    ? ''
                    : idx === 1 && firstRowHiddenOnDesktop
                    ? 'border-t border-black xl:border-t-0'
                    : 'border-t border-black';

                return (
                  <div
                    key={row.key}
                    className={`${borderClass} pt-[0.32rem] pb-[calc(0.28rem+4px)] md:pt-[0.24rem] md:pb-[calc(0.18rem+4px)] ${
                      row.hideOnMobile ? 'hidden md:grid' : 'flex md:grid'
                    } justify-between items-baseline gap-4 md:grid-cols-4 md:gap-x-fm-1 md:items-baseline ${
                      row.hideOnDesktop ? 'xl:hidden' : ''
                    }`}
                  >
                    <dt className="shrink-0 md:col-span-1 min-w-0 font-normal leading-tight text-left text-black">
                      {row.label}
                    </dt>
                    <dd className="min-w-0 md:col-span-3 font-normal leading-tight text-right md:text-left text-black">
                      {row.valueNode}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
