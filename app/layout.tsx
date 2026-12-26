import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-sans',
  display: 'swap',
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GeoAI Earth Observation Console',
  description:
    'Dark HUD remote-sensing console for Syria agriculture and water monitoring using deterministic synthetic satellite indices.',
  openGraph: {
    title: 'GeoAI Earth Observation Console',
    description:
      'Dark HUD remote-sensing console for Syria agriculture and water monitoring using deterministic synthetic satellite indices.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GeoAI Earth Observation Console',
    description:
      'Dark HUD remote-sensing console for Syria agriculture and water monitoring using deterministic synthetic satellite indices.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`dark ${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-ui antialiased bg-[#070a0f] text-[#e6edf3] overflow-x-hidden" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
