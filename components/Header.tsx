'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import BreakingTicker from '@/components/BreakingTicker';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { CATEGORIES } from '@/lib/categories';
import { OFFICIAL_WHATSAPP_LINK, SITE_URL } from '@/lib/siteConfig';
import { Article } from '@/lib/newsData';
import { Search, Menu, X, ArrowUpRight } from 'lucide-react';

interface HeaderProps {
  activeCategory?: string;
  onSelectCategory?: (category: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  articles?: Article[];
  isAdminView?: boolean;
}

export default function Header({
  activeCategory = 'Discover',
  onSelectCategory,
  searchQuery = '',
  onSearchChange,
  articles = [],
  isAdminView = false,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [editionDate, setEditionDate] = useState('');
  const [isAdminSubdomain, setIsAdminSubdomain] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setEditionDate(
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    );
    if (typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')) {
      setIsAdminSubdomain(true);
    }
  }, []);

  const isAdminContext = isAdminView || isAdminSubdomain || pathname.startsWith('/admin');
  const isMainHomepage = pathname === '/' && !isAdminContext;
  const frontPageHref = isAdminSubdomain ? SITE_URL : '/';
  const visibleCategories = CATEGORIES.filter((cat) => !cat.hidden);

  const handleCategoryClick = (categoryName: string) => {
    if (onSelectCategory) {
      onSelectCategory(categoryName);
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md text-[#0B1120] border-b border-stone-200/90">
      {/* Main Masthead Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop Centered Newspaper Masthead */}
        <div className="hidden lg:grid lg:grid-cols-12 items-center py-4 gap-4">
          {/* Left: Inline Search Control */}
          <div className="col-span-3 flex items-center">
            {isMainHomepage ? (
              showSearchInput ? (
                <div className="flex items-center bg-[#F7F5F0] border border-stone-300 rounded-lg px-3 py-1.5 w-full max-w-[240px] animate-fade-in">
                  <Search className="w-3.5 h-3.5 text-stone-500 mr-2 flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="Search headlines..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    className="bg-transparent text-[#0B1120] focus:outline-none w-full text-xs font-medium placeholder-stone-400"
                    autoFocus
                  />
                  <button
                    onClick={() => {
                      setShowSearchInput(false);
                      onSearchChange?.('');
                    }}
                    className="text-stone-400 hover:text-[#0B1120] ml-1.5"
                    aria-label="Close search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowSearchInput(true)}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 hover:text-[#0B1120] px-3 py-2 rounded-lg hover:bg-[#F7F5F0] border border-transparent hover:border-stone-200 transition-all"
                  title="Search news stories"
                >
                  <Search className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Search Archive</span>
                </button>
              )
            ) : isAdminSubdomain ? (
              <a
                href={SITE_URL}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600 hover:text-[#1D4ED8] transition-colors"
              >
                <span>← Front Page</span>
              </a>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600 hover:text-[#1D4ED8] transition-colors"
              >
                <span>← Front Page</span>
              </Link>
            )}
          </div>

          {/* Center: Iconic Brand Masthead */}
          <div className="col-span-6 flex justify-center">
            {isAdminSubdomain ? (
              <a href={SITE_URL} className="group inline-flex items-center gap-3.5">
                <div className="relative w-12 h-10 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <Image
                    src="/logo.png"
                    alt="West Bridge News Logo"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-[28px] text-[#0B1120] font-editorial-heading leading-none tracking-[-0.02em]">
                    West Bridge News
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-stone-500 mt-1">
                    Journalistic Integrity &amp; Speed
                  </span>
                </div>
              </a>
            ) : (
              <Link href={frontPageHref} className="group inline-flex items-center gap-3.5">
                <div className="relative w-12 h-10 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <Image
                    src="/logo.png"
                    alt="West Bridge News Logo"
                    fill
                    className="object-contain"
                    priority
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-[28px] text-[#0B1120] font-editorial-heading leading-none tracking-[-0.02em]">
                    West Bridge News
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-stone-500 mt-1">
                    Journalistic Integrity &amp; Speed
                  </span>
                </div>
              </Link>
            )}
          </div>

          {/* Right: Editorial CTA */}
          <div className="col-span-3 flex justify-end">
            <a
              href={OFFICIAL_WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#0B1120] hover:bg-[#1D4ED8] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors shadow-xs"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 fill-current text-emerald-400" />
              <span>Join Live Alerts</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-stone-400" />
            </a>
          </div>
        </div>

        {/* Mobile & Tablet Compact Masthead */}
        <div className="flex lg:hidden items-center justify-between h-14">
          {isAdminSubdomain ? (
            <a href={SITE_URL} className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-8 flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="West Bridge News Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-lg text-[#0B1120] font-editorial-heading leading-none tracking-tight truncate">
                  West Bridge News
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mt-0.5">
                  West Africa Bureau
                </span>
              </div>
            </a>
          ) : (
            <Link href={frontPageHref} className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-8 flex-shrink-0">
                <Image
                  src="/logo.png"
                  alt="West Bridge News Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-lg text-[#0B1120] font-editorial-heading leading-none tracking-tight truncate">
                  West Bridge News
                </span>
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mt-0.5">
                  West Africa Bureau
                </span>
              </div>
            </Link>
          )}

          <div className="flex items-center gap-1 flex-shrink-0">
            {isMainHomepage && (
              <button
                onClick={() => {
                  setShowSearchInput(!showSearchInput);
                  if (mobileMenuOpen) setMobileMenuOpen(false);
                }}
                className="w-10 h-10 flex items-center justify-center text-[#0B1120] hover:bg-stone-100 rounded-lg transition-colors"
                aria-label="Toggle Search"
              >
                {showSearchInput ? (
                  <X className="w-5 h-5 text-[#1D4ED8]" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
              </button>
            )}

            <button
              onClick={() => {
                setMobileMenuOpen(!mobileMenuOpen);
                if (showSearchInput) setShowSearchInput(false);
              }}
              className="w-10 h-10 flex items-center justify-center text-[#0B1120] hover:bg-stone-100 rounded-lg transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {isMainHomepage && showSearchInput && (
        <div className="lg:hidden bg-[#F7F5F0] border-t border-stone-200 px-4 py-3 animate-fade-in">
          <div className="flex items-center bg-white border border-stone-300 rounded-xl px-3.5 py-2.5 shadow-xs">
            <Search className="w-4 h-4 text-[#1D4ED8] mr-2.5 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search breaking news, topics, reports..."
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              className="bg-transparent text-[#0B1120] focus:outline-none w-full text-sm font-medium placeholder-stone-400"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange?.('')}
                className="text-stone-400 hover:text-[#0B1120] ml-2 p-1"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desktop Broadsheet Category Navigation Bar */}
      {isMainHomepage && (
        <nav
          className="hidden lg:block bg-[#F7F5F0] border-t border-stone-200 border-b-2 border-b-[#0B1120]"
          aria-label="News sections"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ul className="flex items-center justify-center gap-7 overflow-x-auto no-scrollbar">
              {visibleCategories.map((cat) => {
                const isActive =
                  activeCategory.toLowerCase() === cat.name.toLowerCase() ||
                  (activeCategory === 'Home' && cat.name === 'Discover');
                return (
                  <li key={cat.name}>
                    <button
                      onClick={() => handleCategoryClick(cat.name)}
                      className={`relative py-3 text-[11px] font-extrabold uppercase tracking-[0.13em] transition-colors whitespace-nowrap ${
                        isActive
                          ? 'text-[#0B1120]'
                          : 'text-stone-500 hover:text-[#0B1120]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {isActive && (
                        <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#1D4ED8]" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      )}

      {/* Mobile & Tablet Swipeable Section Strip (Sticky right under header!) */}
      {isMainHomepage && !mobileMenuOpen && (
        <nav
          className="lg:hidden bg-[#F7F5F0]/95 border-t border-stone-200/90"
          aria-label="Mobile news sections"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-3">
            {visibleCategories.map((cat) => {
              const isActive =
                activeCategory.toLowerCase() === cat.name.toLowerCase() ||
                (activeCategory === 'Home' && cat.name === 'Discover');
              return (
                <button
                  key={cat.name}
                  onClick={() => handleCategoryClick(cat.name)}
                  className={`relative px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.1em] whitespace-nowrap transition-colors flex-shrink-0 ${
                    isActive
                      ? 'text-[#0B1120]'
                      : 'text-stone-500 active:text-[#0B1120]'
                  }`}
                >
                  <span>{cat.name}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-[#1D4ED8] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Breaking Wire Ticker */}
      {articles && articles.length > 0 && <BreakingTicker articles={articles} />}

      {/* Mobile Full-Context Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-stone-200 px-4 py-5 space-y-5 shadow-xl animate-fade-in max-h-[82vh] overflow-y-auto">
          {editionDate && (
            <div className="flex items-center justify-between text-[11px] text-stone-500 pb-3 border-b border-stone-200">
              <span className="font-editorial-mono">{editionDate}</span>
              <span className="font-bold text-emerald-700">Live Desk</span>
            </div>
          )}

          {isMainHomepage && (
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.15em] text-stone-400 mb-2.5">
                Editorial Sections
              </span>
              <div className="grid grid-cols-2 gap-2">
                {visibleCategories.map((cat) => {
                  const IconComp = cat.icon;
                  const isActive =
                    activeCategory.toLowerCase() === cat.name.toLowerCase() ||
                    (activeCategory === 'Home' && cat.name === 'Discover');
                  return (
                    <button
                      key={cat.name}
                      onClick={() => handleCategoryClick(cat.name)}
                      className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-bold transition-all text-left border ${
                        isActive
                          ? 'bg-[#0B1120] text-white border-[#0B1120]'
                          : 'bg-[#F7F5F0] text-[#0B1120] border-stone-200/80 hover:border-stone-300'
                      }`}
                    >
                      <IconComp className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-[#1D4ED8]'}`} />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-stone-200 space-y-3">
            <a
              href={OFFICIAL_WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 bg-[#0B2E26] hover:bg-emerald-900 text-white font-bold text-xs px-4 py-3.5 rounded-xl w-full transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 fill-current text-emerald-300" />
              <span>Join WBN WhatsApp Dispatch</span>
            </a>

            <div className="flex items-center justify-center gap-4 text-xs font-semibold text-stone-500 pt-1">
              <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#0B1120]">
                About
              </Link>
              <span>•</span>
              <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#0B1120]">
                Contact
              </Link>
              <span>•</span>
              <Link href="/privacy" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#0B1120]">
                Privacy
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
