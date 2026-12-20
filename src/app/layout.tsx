import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import ClientProviders from '@/components/ClientProviders';

const sfPro = localFont({
  src: [
    { path: '../../public/fonts/SFProDisplay-200.woff', weight: '200', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-300.woff', weight: '300', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-400.woff', weight: '400', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-500.woff', weight: '500', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-600.woff', weight: '600', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-700.woff', weight: '700', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-800.woff', weight: '800', style: 'normal' },
    { path: '../../public/fonts/SFProDisplay-900.woff', weight: '900', style: 'normal' },
  ],
  variable: '--font-sf-pro',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://invigift.biz.id'
  ),
  title: {
    default: 'Invigift | Kejutan & Hadiah Digital Interaktif dengan Kartu QR',
    template: '%s | Invigift',
  },
  description:
    'Buat halaman hadiah digital personal dengan foto kenangan, musik latar, tautan kustom, dan kartu QR siap cetak. Satu harga transparan Rp 38.000 per template.',
  keywords: [
    'hadiah digital',
    'kado digital interaktif',
    'micro-site kado',
    'kartu ucapan QR code',
    'Invigift Indonesia',
  ],
  openGraph: {
    title: 'Invigift | Kejutan & Hadiah Digital Interaktif dengan Kartu QR',
    description:
      'Buat halaman hadiah digital personal dengan foto kenangan, musik latar, tautan kustom, dan kartu QR siap cetak.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'Invigift',
  },
};

/* Inline theme initializer to prevent flash before hydration */
const themeInitScript = `
(function() {
  try {
    var theme = localStorage.getItem('invigift-theme');
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={sfPro.variable} suppressHydrationWarning>
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
