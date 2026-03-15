import type { Metadata, Viewport } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/sidebar';
import { MobileNav } from '@/components/mobile-nav';
import { Toaster } from '@/components/ui/sonner';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-outfit',
});

export const metadata: Metadata = {
  title: 'Cashflow Control',
  description: 'Gestione finanze personali',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Cashflow',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#1D1D1F',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="it" className={outfit.variable}>
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="font-[family-name:var(--font-outfit)]">
        <Sidebar />
        <main className="md:ml-[220px] min-h-screen pb-20 md:pb-0">
          <div className="max-w-[1120px] mx-auto px-6 md:px-10 py-8">
            {children}
          </div>
        </main>
        <MobileNav />
        <Toaster />
      </body>
    </html>
  );
}
