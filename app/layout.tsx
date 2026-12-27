import type { Metadata, Viewport } from 'next';
import './globals.css';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import {
  BUREAU_EMAIL,
  OFFICIAL_WHATSAPP_LINK,
  OFFICIAL_X_URL,
  SITE_NAME,
  SITE_URL,
} from '@/lib/siteConfig';

const SITE_DESCRIPTION =
  'West Bridge News (WBN) delivers fast, verified breaking news, investigative politics, business, security, and sports across Nigeria and West Africa.';

export const viewport: Viewport = {
  themeColor: '#0B1120',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | Independent West Africa & Global News`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'West Bridge News',
    'WBN News',
    'West Bridge Network',
    'Nigeria News',
    'West Africa Breaking News',
    'Nigerian Politics',
    'Nigerian Business & Economy',
    'African Tech',
    'ECOWAS News',
    'Super Eagles',
    'NPFL',
    'Nollywood',
    'Security Updates Nigeria',
  ],
  authors: [{ name: `${SITE_NAME} Editorial Bureau`, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'news',
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: true,
    date: false,
    address: false,
    email: true,
    url: true,
  },
  alternates: {
    canonical: SITE_URL,
    types: {
      'application/rss+xml': `${SITE_URL}/feed.xml`,
    },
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
    title: `${SITE_NAME} | Independent West Africa & Global News`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/icon.png`,
        width: 512,
        height: 512,
        alt: `${SITE_NAME} Official Logo`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@WestBridgeNet',
    creator: '@WestBridgeNet',
    title: `${SITE_NAME} | Independent West Africa & Global News`,
    description: SITE_DESCRIPTION,
    images: [`${SITE_URL}/icon.png`],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { url: '/android-chrome-192x192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLdGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsMediaOrganization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: ['WBN', 'West Bridge Network', 'West Bridge News Nigeria'],
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        email: BUREAU_EMAIL,
        logo: {
          '@type': 'ImageObject',
          '@id': `${SITE_URL}/#logo`,
          url: `${SITE_URL}/icon.png`,
          contentUrl: `${SITE_URL}/icon.png`,
          width: 512,
          height: 512,
          caption: SITE_NAME,
        },
        image: { '@id': `${SITE_URL}/#logo` },
        sameAs: [OFFICIAL_X_URL, OFFICIAL_WHATSAPP_LINK],
        areaServed: ['Nigeria', 'West Africa', 'Global'],
        publishingPrinciples: `${SITE_URL}/about`,
        correctionsPolicy: `${SITE_URL}/terms`,
        actionableFeedbackPolicy: `${SITE_URL}/contact`,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            email: BUREAU_EMAIL,
            contactType: 'editorial desk',
            availableLanguage: ['English'],
          },
          {
            '@type': 'ContactPoint',
            telephone: '+2348140097546',
            contactType: 'advertising and partnerships',
            availableLanguage: ['English'],
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: 'WBN',
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is West Bridge News (WBN)?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'West Bridge News (WBN), published at westbridgenews.com, is an independent digital newspaper headquartered in Nigeria covering breaking national affairs, politics, security, business, sports, entertainment, and global news across West Africa.',
            },
          },
          {
            '@type': 'Question',
            name: 'What news categories does West Bridge News cover?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'West Bridge News covers National affairs, Politics, Security, Business and Economy, Sports (Super Eagles, NPFL, CAF, Premier League), Entertainment, and World news.',
            },
          },
          {
            '@type': 'Question',
            name: 'How can I receive live breaking news alerts from West Bridge News?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Readers can join the official West Bridge News WhatsApp Dispatch Group or follow @WestBridgeNet on X for real-time headlines and daily West Africa briefings.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do I contact West Bridge News or submit a press release?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: `You can reach the West Bridge News editorial bureau by email at ${BUREAU_EMAIL} or through the Contact News Bureau page at ${SITE_URL}/contact.`,
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="en">
      <head>
        <meta name="google-site-verification" content="8H9PnX15pMnyrklgt50-6imvO_AzOTI2A_q56z7hnMU" />
        <meta name="google-adsense-account" content="ca-pub-2586916860240984" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${SITE_NAME} RSS Feed`}
          href={`${SITE_URL}/feed.xml`}
        />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2586916860240984"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;0,6..72,800;1,6..72,400;1,6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
      </head>
      <body className="antialiased bg-[#F7F5F0] text-[#0B1120] font-sans selection:bg-blue-600/15 selection:text-blue-950">
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
