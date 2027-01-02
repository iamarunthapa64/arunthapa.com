import { Lora } from 'next/font/google';
import Script from 'next/script';
import Sidebar from '@/components/Sidebar';
import './globals.css';

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-lora',
  display: 'swap',
});

export const metadata = {
  title: 'Arun Thapa',
  description: 'Filmmaker and photographer based out of Delhi.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={lora.variable}>
      <body>
        <div className="wrap">
          <Sidebar />
          <main>{children}</main>
          <footer>© 2026 Arun Thapa</footer>
        </div>
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "71a77195350042ea9fec0dc69beed6d5"}'
          type="module"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
