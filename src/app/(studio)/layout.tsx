import React from 'react';

export default function StudioRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nb" className="h-full">
      <body className="m-0 p-0 h-full bg-white text-black antialiased">{children}</body>
    </html>
  );
}
