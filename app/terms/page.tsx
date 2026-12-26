import React from 'react';
import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { BUREAU_EMAIL } from '@/lib/siteConfig';
import { FileText, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service & Disclaimer',
  description:
    'West Bridge News (WBN) Terms of Service, copyright notices, content licensing, and publishing disclaimers.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Broadsheet Header */}
        <header className="editorial-double-rule py-6 sm:py-8 space-y-3">
          <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] inline-flex items-center gap-2">
            <FileText className="w-3.5 h-3.5" />
            <span>Legal Agreement &amp; Content Licensing</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading leading-[1.1] tracking-tight">
            Terms of Service &amp; Disclaimer
          </h1>
          <p className="text-stone-600 text-sm max-w-2xl leading-relaxed">
            By accessing or using West Bridge News (westbridgenews.com), you agree to be bound by the following terms, conditions, and publishing disclaimers.
          </p>
        </header>

        {/* Policy Body */}
        <article className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 space-y-8 text-stone-700 text-sm leading-relaxed">
          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
              <span>1. Intellectual Property &amp; Copyright</span>
            </h2>
            <p>
              All original investigative reporting, text, articles, headlines, graphics, photos, and branding published on <strong>West Bridge News (WBN)</strong> are protected by international copyright laws and trade governance.
            </p>
            <p>
              No portion of WBN content may be reproduced, redistributed, scraped, or republished on third-party portals without explicit written authorization or clear hyperlinked attribution to <strong>https://westbridgenews.com</strong>.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#1D4ED8]" />
              <span>2. Reader Conduct &amp; Discussion Guidelines</span>
            </h2>
            <p>
              WBN welcomes constructive civic discourse in article comment sections. However, readers agree not to post:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Hate speech, defamatory remarks, harassment, or threats against individuals or groups.</li>
              <li>Unauthorized commercial promotions, spam links, or malicious code.</li>
              <li>Unverified rumors or false impersonation of public officials.</li>
            </ul>
            <p className="text-xs text-stone-500 italic">
              WBN editorial moderators reserve the right to remove non-compliant comments.
            </p>
          </section>

          <section className="space-y-3 border-b border-stone-200/80 pb-6">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#1D4ED8]" />
              <span>3. Editorial Disclaimer &amp; Corrections Policy</span>
            </h2>
            <p>
              While WBN enforces strict fact-checking protocols, articles are provided for informational and journalistic purposes. WBN assumes no legal liability for independent commercial or personal decisions made by readers based on published articles.
            </p>
            <p>
              If a factual error occurs, our newsroom is committed to issuing immediate public corrections in accordance with our transparent editorial policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
              4. Governing Law
            </h2>
            <p>
              These Terms of Service are governed by and construed in accordance with international digital publishing laws and sub-regional media regulatory frameworks.
            </p>
            <div className="p-4 bg-[#F7F5F0] border border-stone-200 rounded-xl font-semibold text-[#0B1120] text-xs space-y-1">
              <div>West Bridge News Legal Desk</div>
              <div>
                Email:{' '}
                <a href={`mailto:${BUREAU_EMAIL}`} className="text-[#1D4ED8] underline">
                  {BUREAU_EMAIL}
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
