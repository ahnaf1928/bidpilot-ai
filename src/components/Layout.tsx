import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { navigate } from '../lib/router.ts';
import { useApp } from '../context/AppContext.tsx';

const PRIMARY_NAV = [
  { href: '/app', label: 'Workspace' },
  { href: '/features', label: 'Features' },
  { href: '/data', label: 'Knowledge Base' },
  { href: '/pitchdeck', label: 'Pitch Deck' },
  { href: '/audit', label: 'Audit' },
];

const FOOTER_LINKS = [
  { href: '/app', label: 'Workspace' },
  { href: '/features', label: 'Features (F1–F10)' },
  { href: '/demo-user', label: 'Demo Writer' },
  { href: '/demo-admin', label: 'Demo Admin' },
  { href: '/admin', label: 'Admin Console' },
  { href: '/data', label: 'Data & Memory' },
  { href: '/security', label: 'Security' },
  { href: '/architecture', label: 'Architecture' },
  { href: '/presentation', label: 'Presentation' },
  { href: '/pitchdeck', label: 'Pitch Deck' },
  { href: '/audit', label: 'Self-Audit' },
];

export function Layout({ pathname, children }: { pathname: string; children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { recoveredNotice, dismissRecoveredNotice } = useApp();

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: exactly 3 zones (Brand wordmark — 5 links — 1 primary CTA) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BidPilot AI
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Primary">
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.href || (item.href === '/app' && (pathname === '/demo-user' || pathname === '/demo-admin'));
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleLink(e, item.href)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                    active
                      ? 'text-indigo-600 border-indigo-600'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/demo-user"
              onClick={(e) => handleLink(e, '/demo-user')}
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Try demo
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {PRIMARY_NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  pathname === item.href
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
              <a
                href="/demo-user"
                onClick={(e) => handleLink(e, '/demo-user')}
                className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg"
              >
                Try demo (Writer)
              </a>
              <a
                href="/demo-admin"
                onClick={(e) => handleLink(e, '/demo-admin')}
                className="flex-1 text-center px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg"
              >
                Demo Admin
              </a>
            </div>
          </div>
        )}
      </header>

      {recoveredNotice && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-sm">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <span>{recoveredNotice}</span>
            <button
              type="button"
              onClick={dismissRecoveredNotice}
              className="text-xs font-medium underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-4 space-y-2">
              <div className="text-base font-bold text-slate-900">BidPilot AI</div>
              <p className="text-sm text-slate-600 max-w-sm">
                Proposal compliance workspace for NGOs and IT/consulting SMBs bidding on donor grants, Bangladesh e-GP tenders, and enterprise RFPs.
              </p>
              <p className="text-xs text-slate-500">
                Synthetic demo data only · Browser localStorage · Human approval required before submission.
              </p>
            </div>
            <div className="md:col-span-8">
              <div className="text-xs font-semibold text-slate-900 mb-3">Platform pages</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2 text-sm text-slate-600">
                {FOOTER_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleLink(e, link.href)}
                    className="hover:text-indigo-600 transition-colors whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>Demo role switch is not real authentication. Not legal advice.</span>
            <span>Region: Dhaka, Bangladesh (Asia/Dhaka) · Global roadmap</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
