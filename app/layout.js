import './globals.css';

export const metadata = {
  title: 'Stay Healthy — Stay Happy. Stay Hungry.',
  description:
    'Stay Healthy is a fast, responsive dark streaming experience with proxied playback, dedicated video pages, and curated recommendations.',
  applicationName: 'Stay Healthy',
  icons: {
    icon: [{ url: '/assets/img/favicon.svg?v=20261210', type: 'image/svg+xml' }],
    shortcut: '/assets/img/favicon.svg?v=20261210',
    apple: '/assets/img/favicon.svg?v=20261210',
  },
  openGraph: {
    title: 'Stay Healthy — Stay Happy. Stay Hungry.',
    description: 'Fast, responsive dark streaming with dedicated video pages and proxied playback.',
    type: 'website',
    siteName: 'Stay Healthy',
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
  colorScheme: 'dark',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
