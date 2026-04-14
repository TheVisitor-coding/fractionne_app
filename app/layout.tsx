import type { Metadata, Viewport } from 'next';
import { Archivo, Space_Mono } from 'next/font/google';
import './globals.css';

// Display & UI. Variable weight 400-900. Charge Cyrillic-free latin subset
// pour minimiser le poids — tout est en français ou en tokens ASCII.
const archivo = Archivo({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800', '900'],
  variable: '--font-display',
  display: 'swap',
});

// Chrono & chiffres. Space Mono 700 donne du caractère (zéros barrés,
// serifs subtils) là où JetBrains Mono reste dev-tool-neutral.
const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Fract — Métronome de course',
  description: 'Entraînement fractionné pour la course à pied',
  manifest: '/manifest.json',
  applicationName: 'Fract',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Fract',
  },
};

// `maximumScale` / `userScalable` retirés : bloquer le zoom est un
// anti-pattern d'accessibilité (WIG). Le double-tap zoom est quand même
// désactivé globalement via `touch-action: manipulation` en CSS.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A0E1A',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${archivo.variable} ${spaceMono.variable}`}>
      <body className="min-h-dvh min-h-screen bg-surface-ink font-sans text-ink-primary antialiased">
        {children}
        <div className="rotate-warning" aria-hidden>
          Tourne ton téléphone en portrait
        </div>
      </body>
    </html>
  );
}
