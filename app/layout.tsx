import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Votnet Shop — Planners and guides for a glowing, organized life',
  description: 'Beauty routines, style guides, lifestyle planners and AI tools. Instant PDF delivery via Selar.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
