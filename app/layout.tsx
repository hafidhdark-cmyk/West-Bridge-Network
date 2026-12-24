import type { Metadata, Viewport } from 'next';
import './globals.css';
import {
  ADSENSE_CLIENT_ID,
  OFFICIAL_WHATSAPP_LINK,
  SITE_NAME,
  SITE_URL,
} from '@/lib/siteConfig';

export const viewport: Viewport = {
  themeColor: '#0F172A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Journalistic Integrity & Speed`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'West Bridge News (WBN) is a premier digital news platform committed to speed, accuracy, and investigative integrity across West Africa and global news.',
  keywords: [
    'West Bridge News',
    'WBN News',
    'Nigeria News',
    'West Africa Headlines',
    'Breaking News',
    'African Tech',
    'ECOWAS',
    'African Business',
    'Super Eagles',
    'Nollywood',
    'Security',
    'Lifestyle',
  ],
  authors: [{ name: `${SITE_NAME} Editorial Bureau` }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  other: {
    'google-adsense-account': ADSENSE_CLIENT_ID,
  },
  verification: {
    google: '8H9PnX15pMnyrklgt50-6imvO_AzOTI2A_q56z7hnMU',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Journalistic Integrity & Speed`,
    description:
      'Premier digital news platform committed to speed, accuracy, and investigative integrity across West Africa.',
    images: [
      {
        url: `${SITE_URL}/logo.png`,
        width: 800,
        height: 800,
        alt: `${SITE_NAME} Logo`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | Journalistic Integrity & Speed`,
    description:
      'Premier digital news platform committed to speed, accuracy, and investigative integrity across West Africa.',
    images: [`${SITE_URL}/logo.png`],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/android-chrome-192x192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-touch-icon.png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLdOrg = {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: [OFFICIAL_WHATSAPP_LINK],
    publishingPrinciples: `${SITE_URL}/#editorial-policy`,
  };

  const jsonLdWebSite = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en">
      <head>
        <meta name="google-site-verification" content="8H9PnX15pMnyrklgt50-6imvO_AzOTI2A_q56z7hnMU" />
        <meta name="google-adsense-account" content={ADSENSE_CLIENT_ID} />
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
          crossOrigin="anonymous"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/android-chrome-192x192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;0,6..72,800;1,6..72,400;1,6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdOrg) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebSite) }}
        />
      </head>
      <body className="antialiased bg-[#F7F5F0] text-[#0B1120] font-sans selection:bg-blue-600/15 selection:text-blue-950">
        {children}
      </body>
    </html>
  );
}
