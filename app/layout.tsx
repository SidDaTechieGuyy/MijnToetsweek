import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const siteUrl = 'https://toetsweek-planner.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'MijnToetsweek – toetsweek planner voor scholieren',
    template: '%s | MijnToetsweek',
  },
  description: 'Plan toetsen, leerwerk en dagelijkse studietijd overzichtelijk in één rustige toetsweek planner voor scholieren.',
  applicationName: 'MijnToetsweek',
  keywords: ['toetsweek planner', 'toetsen plannen', 'huiswerk planner', 'leerwerk plannen', 'schoolplanner', 'studieplanner', 'scholieren'],
  authors: [{ name: 'MijnToetsweek' }],
  creator: 'MijnToetsweek',
  publisher: 'MijnToetsweek',
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'nl_NL',
    url: siteUrl,
    siteName: 'MijnToetsweek',
    title: 'MijnToetsweek – toetsweek planner voor scholieren',
    description: 'Plan toetsen, leerwerk en dagelijkse studietijd overzichtelijk in één rustige toetsweek planner.',
  },
  twitter: {
    card: 'summary',
    title: 'MijnToetsweek – toetsweek planner voor scholieren',
    description: 'Plan je toetsweek, toetsen en leerwerk overzichtelijk op één plek.',
  },
  generator: 'v0.app',
  verification: {
    google: 'GyavsJWb500_2Vnz0Vk8y-4SgcydkYDWk9drqyuIfD4',
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
