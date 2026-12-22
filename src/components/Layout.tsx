import React, { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  noPadding?: boolean;
  projectTitle?: ReactNode | string;
  projectTitleEn?: string;
  hideMobileFooter?: boolean;
}

export default function Layout({
  children,
  noPadding = false,
  projectTitle,
  projectTitleEn,
  hideMobileFooter = false,
}: LayoutProps) {
  return (
    <div className="flex flex-col min-h-screen text-[1rem] bg-white text-black relative w-full min-w-0">
      <Header projectTitle={projectTitle} projectTitleEn={projectTitleEn} />
      <main
        className={`${
          noPadding ? '' : 'pt-[4.25rem] md:pt-24 pb-mobile-module-gap md:landscape:pb-42 xl:pb-42'
        } w-full min-w-0 grow`}
      >
        {children}
      </main>
      {hideMobileFooter ? (
        <div className="hidden md:landscape:block xl:block">
          <Footer />
        </div>
      ) : (
        <Footer />
      )}
    </div>
  );
}
