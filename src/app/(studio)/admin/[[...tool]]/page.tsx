import StudioWrapper from './StudioWrapper';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Sanity Studio — Studio Tenev',
  robots: 'noindex, nofollow',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function AdminStudioPage() {
  return <StudioWrapper />;
}
