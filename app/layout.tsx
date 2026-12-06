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
  themeColor: '#2f3d34',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/app-icon.jpg" />
        <link rel="apple-touch-icon" href="/app-icon.jpg" />
      </head>
      <body>{children}</body>
    </html>
  );
}
