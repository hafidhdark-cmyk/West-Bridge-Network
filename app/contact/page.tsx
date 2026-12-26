'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { ADVERTISE_WHATSAPP_LINK, BUREAU_EMAIL } from '@/lib/siteConfig';
import { Mail, MapPin, Send, HelpCircle, CheckCircle2, ArrowUpRight } from 'lucide-react';

export default function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !message) return;

    setIsSubmitted(true);

    const mailtoUrl = `mailto:${BUREAU_EMAIL}?subject=${encodeURIComponent(
      subject || 'News Bureau Inquiry'
    )}&body=${encodeURIComponent(
      `Name: ${fullName}\nEmail: ${email}\n\nMessage:\n${message}`
    )}`;

    setTimeout(() => {
      window.location.href = mailtoUrl;
    }, 800);

    setTimeout(() => {
      setFullName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setIsSubmitted(false);
    }, 5000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Broadsheet Section Masthead */}
        <header className="editorial-double-rule py-6 sm:py-8 space-y-3">
          <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] inline-flex items-center gap-2">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Editorial &amp; Corporate Desk</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading leading-[1.1] tracking-tight">
            Contact News Bureau
          </h1>
          <p className="text-stone-600 text-sm sm:text-base max-w-3xl leading-relaxed">
            Have a news tip, correction request, press release, or advertising inquiry? Reach out directly to our editorial desk.
          </p>
        </header>

        {/* Balanced 12-Column Editorial Split: Direct Form (7 Cols) + Bureau Channels (5 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Direct Message Form (Fills Full Card Width Cleanly) */}
          <section className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="border-b-2 border-[#0B1120] pb-3.5">
              <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
                Send a Direct Message
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Messages route straight to our newsroom inbox ({BUREAU_EMAIL}).
              </p>
            </div>

            {isSubmitted && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 p-4 rounded-xl flex items-start gap-3 animate-fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">Opening Your Email Client</h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Your inquiry is addressed to {BUREAU_EMAIL}.
                  </p>
                </div>
              </div>
            )}

            <form className="space-y-4 w-full" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-name"
                    className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                  >
                    Your Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    placeholder="e.g. Samuel Okonkwo"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-3 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-xs font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    placeholder="e.g. samuel@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-3 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-xs font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-subject"
                  className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  placeholder="e.g. News Tip, Correction Request, or Partnership"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-3 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-xs font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-message"
                  className="block text-[11px] font-extrabold text-[#0B1120] uppercase tracking-[0.12em]"
                >
                  Your Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  placeholder="Write your message or press release details here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3.5 bg-[#F7F5F0] border border-stone-300 rounded-xl text-base sm:text-xs font-medium text-[#0B1120] placeholder-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto bg-[#0B1120] hover:bg-[#1D4ED8] text-white font-bold text-xs px-7 py-3.5 rounded-xl transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Message to Bureau</span>
              </button>
            </form>
          </section>

          {/* Direct Channels Sidebar */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-2.5">
              <div className="flex items-center gap-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#1D4ED8]">
                <Mail className="w-3.5 h-3.5" />
                <span>Editorial Inbox</span>
              </div>
              <h3 className="font-bold text-[#0B1120] text-base font-editorial-heading">
                News Bureau Email
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                For news tips, press releases, right-of-reply submissions, and editorial feedback:
              </p>
              <a
                href={`mailto:${BUREAU_EMAIL}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline pt-1"
              >
                <span>{BUREAU_EMAIL}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="bg-[#08241E] text-white border border-emerald-900/70 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
                <span>Commercial Desk</span>
              </div>
              <h3 className="font-bold text-base font-editorial-heading">
                Advertising &amp; Partnerships
              </h3>
              <p className="text-xs text-emerald-100/85 leading-relaxed">
                Connect directly with our corporate media desk on WhatsApp for sponsored placements and campaigns.
              </p>
              <a
                href={ADVERTISE_WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors w-full"
              >
                <WhatsAppIcon className="w-4 h-4 text-emerald-700 fill-current" />
                <span>Chat +234 814 009 7546</span>
              </a>
            </div>

            <div className="bg-white border border-stone-200/90 rounded-2xl p-6 space-y-2.5">
              <div className="flex items-center gap-2 font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Bureau Location</span>
              </div>
              <h3 className="font-bold text-[#0B1120] text-base font-editorial-heading">
                Regional Headquarters
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                West Bridge News Bureau,<br />
                Abuja &amp; Lagos Editorial Desks,<br />
                Nigeria.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
