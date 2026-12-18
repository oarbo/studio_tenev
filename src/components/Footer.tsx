import React from 'react';
import { getSiteSettings } from '@/sanity/client';
import { formatTelHref } from '@/utils/format';
import FooterClient from './FooterClient';

export default async function Footer() {
  const siteSettings = await getSiteSettings();
  const currentYear = new Date().getFullYear();
  const phone = siteSettings?.contactPhone || '+47 950 40 910';
  const phoneHref = formatTelHref(phone);

  return (
    <FooterClient
      instagram={siteSettings?.instagram}
      studioName={siteSettings?.studioName}
      address={siteSettings?.address}
      contactEmail={siteSettings?.contactEmail || 'hello@studiotenev.com'}
      phone={phone}
      phoneHref={phoneHref}
      currentYear={currentYear}
    />
  );
}
