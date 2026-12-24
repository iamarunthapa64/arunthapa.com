'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'home', match: (p) => p === '/' },
  { href: '/projects', label: 'projects', match: (p) => p === '/projects' || p.startsWith('/projects/') },
  { href: '/commercial', label: 'commercial', match: (p) => p === '/commercial' },
  { href: '/contact', label: 'contact', match: (p) => p === '/contact' },
];

export default function Sidebar() {
  const pathname = usePathname() || '/';

  return (
    <header>
      <nav className="menu" aria-label="Pages">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link className="brand" href="/">
        Arun Thapa
      </Link>
      <div className="social">
        <a href="https://instagram.com/arun.vhs" aria-label="Instagram" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM7.6 2h8.8A5.6 5.6 0 0 1 22 7.6v8.8a5.6 5.6 0 0 1-5.6 5.6H7.6A5.6 5.6 0 0 1 2 16.4V7.6A5.6 5.6 0 0 1 7.6 2Zm0 1.8a3.8 3.8 0 0 0-3.8 3.8v8.8a3.8 3.8 0 0 0 3.8 3.8h8.8a3.8 3.8 0 0 0 3.8-3.8V7.6a3.8 3.8 0 0 0-3.8-3.8H7.6Z" />
          </svg>
        </a>
        <a href="https://youtube.com/@arunthapa.?si=CJUXgUlb9vKVxasW" aria-label="YouTube" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22 8.2a2.8 2.8 0 0 0-2-2C18.3 5.7 12 5.7 12 5.7s-6.3 0-8 .5a2.8 2.8 0 0 0-2 2C1.6 9.900 1.6 12 1.6 12s0 2.1.4 3.8a2.8 2.8 0 0 0 2 2c1.7.5 8 .5 8 .5s6.3 0 8-.5a2.8 2.8 0 0 0 2-2c.4-1.7.4-3.8.4-3.8s0-2.1-.4-3.8ZM10 15V9l5.200 3L10 15Z" />
          </svg>
        </a>
      </div>
    </header>
  );
}
