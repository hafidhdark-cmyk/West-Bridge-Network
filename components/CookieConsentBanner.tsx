'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Cookie } from 'lucide-react';

const CONSENT_STORAGE_KEY = 'wbn_cookie_consent_v1';

export default function CookieConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Ignore storage restrictions in private browsing
    }
  }, [pathname]);

  if (!visible || pathname?.startsWith('/admin')) {
    return null;
  }

  const handleChoice = (choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  return (
    <div
      id="cookie-consent-banner"
      data-adsense-consent-banner="true"
      role="dialog"
      aria-label="Cookie consent notice"
      className="fixed bottom-16 lg:bottom-4 left-3 right-3 z-50 max-w-2xl mx-auto bg-[#0B1120] text-stone-100 border border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-2xl animate-fade-in"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Cookie className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-xs text-stone-300 leading-relaxed">
            West Bridge News uses cookies to improve site performance, measure readership, and serve relevant ads via Google AdSense. Read our{' '}
            <Link href="/privacy" className="text-blue-400 hover:text-blue-300 underline font-semibold">
              Privacy Policy
            </Link>{' '}
            for opt-out options.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 justify-end">
          <button
            type="button"
            onClick={() => handleChoice('essential')}
            className="px-3.5 py-2 rounded-xl border border-stone-600 hover:border-stone-400 text-stone-200 hover:text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleChoice('accepted')}
            className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-600 text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
