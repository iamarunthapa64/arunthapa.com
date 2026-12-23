import { Lora } from 'next/font/google';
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
      </body>
    </html>
  );
}
