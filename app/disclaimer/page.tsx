import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { BUREAU_EMAIL, SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { AlertTriangle, ShieldCheck, ExternalLink, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description:
    'Editorial, informational, financial, health, and third-party advertising disclaimer for West Bridge News (westbridgenews.com).',
};

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        <header className="editorial-double-rule py-6 sm:py-8 space-y-3">
          <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] inline-flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Editorial &amp; Publishing Notice</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading leading-[1.1] tracking-tight">
            Disclaimer
          </h1>
          <p className="font-editorial-mono text-xs text-stone-500">
            Effective Date: December 2026 • {SITE_NAME} ({SITE_URL})
          </p>
        </header>

        <article className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 space-y-8 text-stone-700 text-sm leading-relaxed">
          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
              <span>1. General Informational Purpose</span>
            </h2>
            <p>
              All reporting, news dispatches, commentary, and editorial content published on{' '}
              <strong>{SITE_NAME}</strong> (<strong>{SITE_URL}</strong>) are provided in good faith for general news and informational purposes only. While our editorial bureau works diligently to verify facts and update developing stories promptly, we make no warranties regarding the absolute completeness or permanence of rapidly evolving news events.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#1D4ED8]" />
              <span>2. No Professional Legal, Financial, or Medical Advice</span>
            </h2>
            <p>
              Articles published across our Business, Economy, Health, Tech, or Security desks do not constitute licensed financial, investment, legal, or medical advice. Always consult an appropriately qualified professional before making financial, legal, or healthcare decisions based on news reports.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-[#1D4ED8]" />
              <span>3. Third-Party Advertising &amp; External Links</span>
            </h2>
            <p>
              {SITE_NAME} displays third-party advertisements—including through Google AdSense—and may include links to external websites or official statements. The appearance of an advertisement or external link does not imply endorsement by our newsroom, and we are not responsible for the content or privacy practices of external sites. For cookie and advertising opt-out details, see our{' '}
              <Link href="/privacy" className="text-[#1D4ED8] underline font-semibold">
                Privacy Policy
              </Link>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
              4. Corrections &amp; Right of Reply
            </h2>
            <p>
              If you believe a published report contains a factual inaccuracy or wish to submit an official clarification, please contact our Editorial Desk directly:
            </p>
            <div className="p-4 bg-[#F7F5F0] border border-stone-200 rounded-xl font-semibold text-[#0B1120] text-xs space-y-1">
              <div>West Bridge News Editorial Bureau</div>
              <div>
                Email:{' '}
                <a href={`mailto:${BUREAU_EMAIL}`} className="text-[#1D4ED8] underline">
                  {BUREAU_EMAIL}
                </a>
              </div>
              <div>
                Contact Form:{' '}
                <Link href="/contact" className="text-[#1D4ED8] underline">
                  {SITE_URL}/contact
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
