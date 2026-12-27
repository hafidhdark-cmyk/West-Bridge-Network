import React from 'react';
import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { BUREAU_EMAIL, SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { Shield, Lock, Eye, CheckCircle2, Globe } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'West Bridge News (WBN) Privacy Policy explaining reader data protection, cookies usage, Google AdSense compliance, and opt-out rights.',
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
            Effective Date: December 2026 • {SITE_NAME} (WBN)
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
              West Bridge News (&quot;WBN&quot;, &quot;we&quot;, &quot;our&quot;) operates <strong>{SITE_URL}</strong>. We do not collect personal information from casual readers unless voluntarily provided through newsroom inquiries, comment submissions, or email correspondence.
            </p>
            <p>
              Standard technical log data automatically collected when accessing our site may include browser type, device category, referring pages, approximate regional location, timestamps, and anonymized IP telemetry used for security and performance.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#1D4ED8]" />
              <span>2. Google AdSense &amp; Third-Party Advertising Cookies</span>
            </h2>
            <p>
              We partner with third-party advertising vendors, including <strong>Google AdSense</strong>, to support independent journalism on {SITE_NAME}:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-stone-600">
              <li>
                Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to {SITE_NAME} or other websites across the Internet.
              </li>
              <li>
                Google&apos;s use of advertising cookies enables it and its partners to serve ads to visitors based on their visit to {SITE_NAME} and/or other sites on the Internet.
              </li>
              <li>
                Visitors may opt out of personalized advertising at any time by visiting{' '}
                <a
                  href="https://myadcenter.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1D4ED8] underline font-semibold"
                >
                  Google Ads Settings (My Ad Center)
                </a>.
              </li>
              <li>
                Visitors may also opt out of third-party vendors&apos; use of cookies for personalized advertising by visiting{' '}
                <a
                  href="https://www.aboutads.info/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1D4ED8] underline font-semibold"
                >
                  www.aboutads.info
                </a>{' '}
                or{' '}
                <a
                  href="https://www.youronlinechoices.eu/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1D4ED8] underline font-semibold"
                >
                  Your Online Choices
                </a>{' '}
                (for EEA/UK visitors).
              </li>
              <li>
                Third-party ad servers or ad networks may use cookies, JavaScript, or web beacons in their respective advertisements. {SITE_NAME} has no direct control over cookies placed by third-party advertisers.
              </li>
            </ul>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#1D4ED8]" />
              <span>3. Regional Privacy Rights (GDPR &amp; CCPA/CPRA)</span>
            </h2>
            <p>
              <strong>EEA, UK &amp; Switzerland (GDPR):</strong> Visitors from the European Economic Area, United Kingdom, and Switzerland have the right to access, correct, delete, or restrict the processing of their personal data, and to withdraw consent for non-essential or advertising cookies at any time via our cookie notice or browser settings.
            </p>
            <p>
              <strong>California Residents (CCPA/CPRA):</strong> California residents may request disclosure or deletion of personal data and opt out of cross-context behavioral advertising using the opt-out links above or by contacting our bureau directly.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
              <span>4. How We Use Information &amp; Children&apos;s Privacy</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Optimize website load speeds, CDN delivery, and mobile reading ergonomics.</li>
              <li>Understand readership interest across news desks to guide editorial reporting.</li>
              <li>Detect and prevent security threats, automated abuse, and invalid ad activity.</li>
              <li>Respond to reader tips, press releases, and correction requests.</li>
            </ul>
            <p className="text-xs text-stone-500 pt-1">
              {SITE_NAME} does not knowingly collect Personal Identifiable Information from children under the age of 13. If you believe a child has submitted personal data, contact us immediately and we will remove it promptly.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
              5. Data Privacy Inquiries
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
