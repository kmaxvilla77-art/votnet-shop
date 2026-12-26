import './globals.css';
import PwaInstall from './components/PwaInstall';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Votnet Shop — Planners and guides for a glowing, organized life',
  description: 'Beauty routines, style guides, lifestyle planners and AI tools. Instant PDF delivery via Selar.',
  manifest: '/manifest.webmanifest',
  themeColor: '#141312',
  appleWebApp: { capable: true, title: 'Votnet Shop', statusBarStyle: 'default' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}<PwaInstall /></body>
    </html>
  );
}
