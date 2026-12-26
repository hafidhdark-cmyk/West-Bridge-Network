import React from 'react';
import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { BUREAU_EMAIL, SITE_URL } from '@/lib/siteConfig';
import { Shield, Lock, Eye, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'West Bridge News (WBN) Privacy Policy explaining reader data protection, cookies usage, Google AdSense compliance, and reader rights.',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Broadsheet Header */}
        <header className="editorial-double-rule py-6 sm:py-8 space-y-3">
          <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] inline-flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Data Protection &amp; Compliance</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading leading-[1.1] tracking-tight">
            Privacy Policy
          </h1>
          <p className="font-editorial-mono text-xs text-stone-500">
            Last Updated: August 2026 • West Bridge News (WBN)
          </p>
        </header>

        {/* Policy Body */}
        <article className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 space-y-8 text-stone-700 text-sm leading-relaxed">
          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#1D4ED8]" />
              <span>1. Information We Collect</span>
            </h2>
            <p>
              West Bridge News (&quot;WBN&quot;, &quot;we&quot;, &quot;our&quot;) operates <strong>https://westbridgenews.com</strong>. We collect zero personal data from casual readers unless voluntarily provided through newsroom inquiries, comment submissions, or email subscriptions.
            </p>
            <p>
              Automated analytical log data collected when accessing our site includes your device Internet Protocol (IP) address, browser type, operating system version, referring pages, time spent per article, and standard web request telemetry.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#1D4ED8]" />
              <span>2. Cookies &amp; Advertising Partners (Google AdSense)</span>
            </h2>
            <p>
              We partner with third-party advertising vendors, including <strong>Google AdSense</strong>, to serve relevant advertisements to our readers.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-stone-600">
              <li>
                Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to West Bridge News or other websites across the Internet.
              </li>
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to our site and/or other sites on the Internet.
              </li>
              <li>
                Users may opt out of personalized advertising by visiting Google&apos;s{' '}
                <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] underline">
                  Ads Settings
                </a>{' '}
                or by opting out at{' '}
                <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] underline">
                  www.aboutads.info
                </a>.
              </li>
            </ul>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
              <span>3. How We Use Information</span>
            </h2>
            <p>Data collected is strictly used to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Optimize website load speeds, CDN routing, and mobile responsiveness.</li>
              <li>Analyze reader engagement across news categories to refine investigative reporting.</li>
              <li>Detect and prevent security threats, bot attacks, and illegal traffic manipulation.</li>
              <li>Respond to reader inquiries, press releases, and editorial feedback.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
              4. Data Privacy Inquiries
            </h2>
            <p>
              If you have any questions regarding this Privacy Policy or your data rights, please contact our Editorial Bureau:
            </p>
            <div className="p-4 bg-[#F7F5F0] border border-stone-200 rounded-xl font-semibold text-[#0B1120] text-xs space-y-1">
              <div>West Bridge News Privacy Desk</div>
              <div>
                Email:{' '}
                <a href={`mailto:${BUREAU_EMAIL}`} className="text-[#1D4ED8] underline">
                  {BUREAU_EMAIL}
                </a>
              </div>
              <div>
                Website:{' '}
                <a href={SITE_URL} className="text-[#1D4ED8] underline">
                  {SITE_URL}
                </a>
              </div>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
