import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ShieldCheck, Award, Globe, Users, Target, ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about West Bridge News (WBN), our mission, editorial principles, investigative integrity, and news bureau operations across West Africa and global markets.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Broadsheet Section Masthead */}
        <header className="editorial-double-rule py-6 sm:py-8 space-y-3">
          <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] inline-flex items-center gap-2">
            <Globe className="w-3.5 h-3.5" />
            <span>Independent Digital Newsroom</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading leading-[1.1] tracking-tight">
            About West Bridge News
          </h1>
          <p className="text-stone-600 text-sm sm:text-base max-w-3xl leading-relaxed">
            West Bridge News (WBN) is a premier digital newspaper committed to speed, investigative accuracy, and non-partisan journalism across West Africa and international markets.
          </p>
        </header>

        {/* Mission & Editorial Standards Split */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 space-y-3.5">
            <div className="inline-flex items-center gap-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1D4ED8]">
              <Target className="w-4 h-4" />
              <span>01 / Mission</span>
            </div>
            <h2 className="text-2xl font-bold text-[#0B1120] font-editorial-heading">Our Mission</h2>
            <p className="text-stone-600 text-sm leading-relaxed">
              To deliver real-time, fact-checked, and comprehensive news reporting that empowers readers, promotes civic transparency, and provides deep analytical insight into regional governance, commerce, security, and technology.
            </p>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 space-y-3.5">
            <div className="inline-flex items-center gap-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
              <Award className="w-4 h-4" />
              <span>02 / Standards</span>
            </div>
            <h2 className="text-2xl font-bold text-[#0B1120] font-editorial-heading">Editorial Standards</h2>
            <p className="text-stone-600 text-sm leading-relaxed">
              We uphold unyielding editorial independence. Our newsroom strictly separates reporting from commercial partnerships, adhering to multi-source verification protocols prior to publishing any report.
            </p>
          </div>
        </section>

        {/* Core Newsroom Pillars */}
        <section className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-10 space-y-6">
          <div className="border-b-2 border-[#0B1120] pb-3.5 flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B1120] font-editorial-heading">
              Our Newsroom Pillars
            </h2>
            <span className="font-editorial-mono text-[10px] uppercase tracking-widest text-stone-400">
              WBN Charter
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 sm:divide-x sm:divide-stone-200">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#0B1120] text-sm">
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
                <span>Verification First</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Every story undergoes rigorous fact-checking and editorial review before broadcast or publication.
              </p>
            </div>

            <div className="space-y-2 sm:pl-8">
              <div className="flex items-center gap-2 font-bold text-[#0B1120] text-sm">
                <Users className="w-4 h-4 text-[#1D4ED8]" />
                <span>Editorial Independence</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Free from political alignment or corporate bias, our loyalty remains solely to the truth and our readers.
              </p>
            </div>

            <div className="space-y-2 sm:pl-8">
              <div className="flex items-center gap-2 font-bold text-[#0B1120] text-sm">
                <Globe className="w-4 h-4 text-[#1D4ED8]" />
                <span>Regional Impact</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Deep coverage across Nigeria, ECOWAS sub-regions, and global economic and sporting hubs.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-stone-500">
              Have a tip, correction, or media inquiry for our editorial desk?
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 bg-[#0B1120] hover:bg-[#1D4ED8] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
            >
              <span>Contact News Bureau</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
