'use client';

import dynamic from 'next/dynamic';

const GridOverlay = dynamic(() => import('./GridOverlay'), { ssr: false });

export default function DevGridOverlayLoader() {
  return <GridOverlay />;
}
