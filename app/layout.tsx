import type { Metadata, Viewport } from 'next';
import { Shrikhand, DM_Sans, Oswald } from 'next/font/google';
import './globals.css';

const display = Shrikhand({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-display' });
const text = DM_Sans({ weight: ['400', '500', '700'], subsets: ['latin'], display: 'swap', variable: '--font-text' });
// the game-style bits: mission popups, the money counter
const cond = Oswald({ weight: '700', subsets: ['latin'], display: 'swap', variable: '--font-cond' });

export const metadata: Metadata = {
  title: 'A present for you', // becomes "Santa Crawl 2026" once the title is revealed (components/Stage.tsx)
  description: 'Christmas Eve pub crawl: 12 pubs, Southend to Old Leigh.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#7d0a16', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${cond.variable}`}>
      <body>{children}</body>
    </html>
  );
}
