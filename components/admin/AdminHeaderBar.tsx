'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogOut } from 'lucide-react';
import { SITE_URL } from '@/lib/siteConfig';

interface AdminActionLink {
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface AdminHeaderBarProps {
  eyebrowIcon: React.ReactNode;
  eyebrowText: string;
  title: string;
  subtitle: string;
  primaryAction?: AdminActionLink;
  secondaryAction?: AdminActionLink;
  liveSiteLabel?: string;
  onLogout: () => void;
}

export default function AdminHeaderBar({
  eyebrowIcon,
  eyebrowText,
  title,
  subtitle,
  primaryAction,
  secondaryAction,
  liveSiteLabel = 'Return to Live Website',
  onLogout,
}: AdminHeaderBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 bg-wbn-navy text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-slate-800">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-wbn-cobalt uppercase font-extrabold tracking-wider">
          {eyebrowIcon}
          <span>{eyebrowText}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black font-editorial-heading">{title}</h1>
        <p className="text-slate-300 text-xs sm:text-sm">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {primaryAction && (
          <Link
            href={primaryAction.href}
            className="bg-wbn-blue hover:bg-blue-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow flex items-center gap-2"
          >
            {primaryAction.icon}
            <span>{primaryAction.label}</span>
          </Link>
        )}
        {secondaryAction && (
          <Link
            href={secondaryAction.href}
            className="bg-slate-800 hover:bg-slate-700 text-blue-200 border border-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
          >
            {secondaryAction.icon}
            <span>{secondaryAction.label}</span>
          </Link>
        )}
        <a
          href={SITE_URL}
          className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-slate-700 transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{liveSiteLabel}</span>
        </a>
        <button
          onClick={onLogout}
          className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 font-bold text-xs px-3.5 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
          title="Log Out of Admin Studio"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
}
