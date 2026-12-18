'use client';

import React from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { renderTypography } from '@/utils/typography';
import { formatTeamList } from '@/utils/format';

interface ProjectMetadataBlockProps {
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  client?: string;
  contractor?: string;
  photographer?: string;
  renderingFirm?: string;
  team?: string[] | string;
}

export default function ProjectMetadataBlock({
  id = 'metadata',
  className = '',
  style,
  client,
  contractor,
  photographer,
  renderingFirm,
  team,
}: ProjectMetadataBlockProps) {
  const { locale, t } = useLanguage();

  const metadataFields: { label: string; value: string }[] = [];

  if (client) {
    metadataFields.push({ label: t('client'), value: client });
  }

  const teamFormatted = formatTeamList(team);
  if (teamFormatted) {
    metadataFields.push({ label: t('team'), value: teamFormatted });
  }

  if (contractor) {
    metadataFields.push({ label: t('contractor'), value: contractor });
  }

  if (photographer) {
    metadataFields.push({ label: t('photographer'), value: photographer });
  }

  if (renderingFirm) {
    metadataFields.push({ label: t('rendering'), value: renderingFirm });
  }

  if (metadataFields.length === 0) return null;

  return (
    <div
      key={id}
      className={`flex flex-col text-[1.125rem] md:text-[1.2rem] leading-(--line-height) text-black ${className}`}
      style={style}
    >
      {metadataFields.map((field) => (
        <div key={field.label} className="leading-(--line-height) text-black">
          <span>{field.label}:</span>{' '}
          <span>{renderTypography(field.value, locale === 'en' ? 'en-GB' : 'nb')}</span>
        </div>
      ))}
    </div>
  );
}
