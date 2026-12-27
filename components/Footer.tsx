'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { CATEGORIES } from '@/lib/categories';
import { ADVERTISE_WHATSAPP_LINK, OFFICIAL_WHATSAPP_LINK } from '@/lib/siteConfig';
import { ArrowUpRight } from 'lucide-react';

interface FooterProps {
  onSelectCategory?: (category: string) => void;
}

export default function Footer({ onSelectCategory }: FooterProps) {
  return (
    <footer className="bg-[#0B1120] text-stone-300 text-xs pt-14 pb-10 mt-16 border-t-4 border-[#1D4ED8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-stone-800">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="relative w-10 h-8 bg-white rounded-md p-1 flex-shrink-0">
                <Image src="/logo.png" alt="WBN Logo" fill className="object-contain p-0.5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-white text-xl font-editorial-heading leading-none">
                  West Bridge News
                </span>
                <span className="font-editorial-mono text-[9px] uppercase tracking-[0.2em] text-blue-400 mt-1">
                  West Africa Bureau
                </span>
              </div>
            </Link>
            <p className="text-stone-400 text-xs leading-relaxed max-w-sm">
              Independent digital journalism committed to speed, accuracy, and investigative integrity across West Africa and global markets.
            </p>
          </div>

          {/* Editorial Desks */}
          <div className="lg:col-span-2">
            <h4 className="font-extrabold text-white text-[10px] mb-4 uppercase tracking-[0.18em]">
              Sections
            </h4>
            <ul className="space-y-2.5">
              {CATEGORIES.filter((c) => !c.hidden && c.name !== 'Discover').map((c) => (
                <li key={c.name}>
                  {onSelectCategory ? (
                    <button
                      onClick={() => onSelectCategory(c.name)}
                      className="text-stone-400 hover:text-white transition-colors"
                    >
                      {c.name}
                    </button>
                  ) : (
                    <Link
                      href={`/?category=${c.name}`}
                      className="text-stone-400 hover:text-white transition-colors"
                    >
                      {c.name}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Bureau & Legal */}
          <div className="lg:col-span-3">
            <h4 className="font-extrabold text-white text-[10px] mb-4 uppercase tracking-[0.18em]">
              Bureau &amp; Governance
            </h4>
            <ul className="space-y-2.5 text-stone-400">
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About West Bridge News
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Newsroom
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-white transition-colors">
                  Disclaimer
                </Link>
              </li>
              <li className="pt-1">
                <a
                  href={ADVERTISE_WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-bold transition-colors"
                >
                  <span>Advertise With Us</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>

          {/* WhatsApp Dispatch */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="font-extrabold text-white text-[10px] uppercase tracking-[0.18em]">
              Live WhatsApp Alerts
            </h4>
            <p className="text-stone-400 leading-relaxed">
              Join thousands of readers getting verified West Africa headlines delivered immediately.
            </p>
            <a
              href={OFFICIAL_WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-3 rounded-xl transition-colors w-full"
            >
              <WhatsAppIcon className="w-4 h-4 text-white fill-current" />
              <span>Join Official WhatsApp Group</span>
            </a>
          </div>
        </div>

        {/* Bottom Copyright Line */}
        <div className="pt-7 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-stone-500">
          <div className="font-editorial-mono">
            © 2026 West Bridge News (WBN). All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-stone-300 transition-colors">
              About
            </Link>
            <Link href="/contact" className="hover:text-stone-300 transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-stone-300 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-stone-300 transition-colors">
              Terms
            </Link>
            <Link href="/disclaimer" className="hover:text-stone-300 transition-colors">
              Disclaimer
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
