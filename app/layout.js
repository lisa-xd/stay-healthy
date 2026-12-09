import './globals.css';

export const metadata = {
  title: 'Stay Healthy — Feel-Good TV, anytime',
  description:
    'Stay Healthy is a clean, fast, dark streaming experience: browse thousands of feel-good videos, search what you love, and watch in full quality on any device.',
  applicationName: 'Stay Healthy',
  icons: {
    icon: '/assets/img/favicon.svg',
    apple: '/assets/img/favicon.svg',
  },
  openGraph: {
    title: 'Stay Healthy — Feel-Good TV, anytime',
    description: 'A clean, fast, dark streaming experience for your feel-good moments.',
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
      <body>{children}</body>
    </html>
  );
}
