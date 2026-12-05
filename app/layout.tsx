import type { Metadata, Viewport } from 'next';
import '../src/styles/global.css';

export const metadata: Metadata = {
  title: 'Pastor Sam',
  description:
    'Pastor Sam’s personal desk for the week — people to call, a sermon in progress, prayer, and the little things that keep a day honest.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Pastor Sam',
  },
};

export const viewport: Viewport = {
  themeColor: '#1E293B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Karla:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/app-icon.jpg" />
        <link rel="apple-touch-icon" href="/app-icon.jpg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
