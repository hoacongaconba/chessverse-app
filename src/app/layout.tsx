import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://chessverse-app.vercel.app'),
  title: 'ChessVerse — Nền Tảng Cờ Vua Toàn Diện (Web & App)',
  description:
    'Chơi cờ với Stockfish 17 WASM, PvP Online theo phòng, Cờ 960, giải đấu Swiss, giải đố Lichess mỗi ngày, học cờ tương tác, phân tích Eval Bar & Tablebase và AI Coach tiếng Việt.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.svg',
    apple: '/icons/icon-192.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: 'ChessVerse',
    title: 'ChessVerse — Nền Tảng Cờ Vua Toàn Diện (Web & App)',
    description:
      'Chơi với 8 Bot Stockfish 17 WASM, đấu PvP Online, Cờ 960, giải Swiss FIDE, giải đố chiến thuật, phân tích bàn cờ và AI Coach tiếng Việt.',
    images: [{ url: '/icons/icon-512.svg', width: 512, height: 512, alt: 'ChessVerse' }],
  },
  twitter: {
    card: 'summary',
    title: 'ChessVerse — Nền Tảng Cờ Vua Toàn Diện',
    description:
      'Stockfish 17 WASM, PvP Online, Cờ 960, giải đấu Swiss, giải đố Lichess & AI Coach tiếng Việt.',
    images: ['/icons/icon-512.svg'],
  },
};

export const viewport: Viewport = {
  themeColor: '#070B0A',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body className={`${beVietnam.variable} ${jetbrainsMono.variable} antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
