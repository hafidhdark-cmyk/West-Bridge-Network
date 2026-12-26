'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Mail,
  KeyRound,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { SITE_URL } from '@/lib/siteConfig';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminSubdomain, setIsAdminSubdomain] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')) {
      setIsAdminSubdomain(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        router.push(returnUrl);
        router.refresh();
      } else {
        setError(data?.error || 'Invalid email or password.');
      }
    } catch (err) {
      console.error('Login submit error:', err);
      setError('Authentication failed. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const BrandLogoLink = isAdminSubdomain ? (
    <a href={SITE_URL} className="inline-flex items-center gap-3 group">
      <div className="relative w-11 h-9 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
        <Image src="/logo.png" alt="West Bridge News" fill className="object-contain" priority />
      </div>
      <div className="flex flex-col">
        <span className="font-bold text-xl text-[#0B1120] font-editorial-heading leading-none tracking-tight">
          West Bridge News
        </span>
        <span className="font-editorial-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] mt-1">
          West Africa Bureau
        </span>
      </div>
    </a>
  ) : (
    <Link href="/" className="inline-flex items-center gap-3 group">
      <div className="relative w-11 h-9 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
        <Image src="/logo.png" alt="West Bridge News" fill className="object-contain" priority />
      </div>
      <div className="flex flex-col">
        <span className="font-bold text-xl text-[#0B1120] font-editorial-heading leading-none tracking-tight">
          West Bridge News
        </span>
        <span className="font-editorial-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] mt-1">
          West Africa Bureau
        </span>
      </div>
    </Link>
  );

  const BackToWebsiteLink = isAdminSubdomain ? (
    <a
      href={SITE_URL}
      className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-[#1D4ED8] transition-colors"
    >
      <ArrowLeft className="w-4 h-4" />
      <span>Return to Front Page</span>
    </a>
  ) : (
    <Link
      href="/"
      className="inline-flex items-center gap-2 text-xs font-bold text-stone-600 hover:text-[#1D4ED8] transition-colors"
    >
      <ArrowLeft className="w-4 h-4" />
      <span>Return to Front Page</span>
    </Link>
  );

  return (
    <main className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#F7F5F0] text-[#0B1120]">
      {/* LEFT COLUMN: WARM EDITORIAL SIGN-IN STUDIO */}
      <section className="lg:col-span-6 flex flex-col justify-between p-5 sm:p-10 lg:p-14 xl:p-16">
        <header className="flex items-center justify-between border-b border-stone-300/80 pb-4">
          {BrandLogoLink}
          <span className="hidden sm:inline-flex items-center gap-1.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            <Lock className="w-3 h-3 text-[#1D4ED8]" />
            <span>Editorial Portal</span>
          </span>
        </header>

        {/* Centered Editorial Form Card */}
        <div className="my-auto py-8 sm:py-10 w-full max-w-md mx-auto">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-9 shadow-xs space-y-6">
            <div className="space-y-2 border-b border-stone-200/80 pb-5">
              <span className="inline-flex items-center gap-1.5 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1D4ED8]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" />
                <span>Authorized Desk Only</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1120] font-editorial-heading tracking-tight leading-tight">
                Newsroom Sign In
              </h1>
              <p className="text-xs sm:text-[13px] text-stone-600 leading-relaxed">
                Enter your credentials to access the editorial desk.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-900 animate-fade-in"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-[#C81E1E] mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold block text-[#C81E1E]">Authentication Failed</span>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                >
                  Bureau Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="editor@westbridgenews.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-sm font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                >
                  Passkey
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your passkey"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-11 py-3 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-sm font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-[#0B1120] transition-colors p-1.5 rounded-lg"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 bg-[#0B1120] hover:bg-[#1D4ED8] text-white font-bold text-sm py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Sign In to Editorial Studio</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <footer className="pt-4 border-t border-stone-300/80 flex items-center justify-between gap-4">
          {BackToWebsiteLink}
          <span className="font-editorial-mono text-[10px] text-stone-500">
            © 2026 WBN
          </span>
        </footer>
      </section>

      {/* RIGHT COLUMN: MINIMAL OBSIDIAN PANEL WITH WBN LOGO ONLY */}
      <aside className="hidden lg:col-span-6 lg:flex items-center justify-center p-16 bg-[#0B1120] border-l-4 border-[#1D4ED8] relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 w-44 h-36 bg-white rounded-2xl p-6 shadow-2xl flex items-center justify-center">
          <div className="relative w-full h-full">
            <Image
              src="/logo.png"
              alt="West Bridge News"
              fill
              className="object-contain"
              priority
            />
          </div>
        </div>
      </aside>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
