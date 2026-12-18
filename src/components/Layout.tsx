import React, { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  noPadding?: boolean;
  projectTitle?: ReactNode | string;
  projectTitleEn?: string;
}

export default function Layout({
  children,
  noPadding = false,
  projectTitle,
  projectTitleEn,
}: LayoutProps) {
  return (
    <div className="flex flex-col min-h-screen text-[1rem] bg-white text-black relative w-full min-w-0">
      <Header projectTitle={projectTitle} projectTitleEn={projectTitleEn} />
      <main
        className={`${
          noPadding ? '' : 'pt-24 pb-[calc(7*var(--fm))] md:pb-42'
        } w-full min-w-0 grow`}
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}
