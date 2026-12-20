import React from 'react';
import { getSiteSettings } from '@/sanity/client';
import FooterClient from './FooterClient';

export default async function Footer() {
  const siteSettings = await getSiteSettings();
  const currentYear = new Date().getFullYear();
  const phone = siteSettings?.contactPhone || '+47 950 40 910';

  return (
    <FooterClient
      instagram={siteSettings?.instagram}
      linkedin={siteSettings?.linkedin}
      spotify={siteSettings?.spotify}
      studioName={siteSettings?.studioName}
      address={siteSettings?.address}
      contactEmail={siteSettings?.contactEmail || 'hello@studiotenev.com'}
      phone={phone}
      currentYear={currentYear}
    />
  );
}
