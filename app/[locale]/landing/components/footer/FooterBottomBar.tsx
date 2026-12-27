'use client';

import {useCopy} from '@/i18n/copy';

import React from 'react';
import {Link} from '@/i18n/navigation';
import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from 'react-icons/fa';
import { FiArrowUp } from 'react-icons/fi';

import LanguageSwitcher from '@/app/components/LanguageSwitcher';

const socialLinks = [
  { href: 'https://www.facebook.com/profile.php?id=61597889530751', label: 'Facebook', icon: FaFacebookF },
  { href: 'https://www.instagram.com/', label: 'Instagram', icon: FaInstagram },
  { href: 'https://www.linkedin.com/company/genzee-video/', label: 'LinkedIn', icon: FaLinkedinIn },
  { href: 'https://www.youtube.com/', label: 'YouTube', icon: FaYoutube },
];

export default function FooterBottomBar() {
  const copy = useCopy();


  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
      <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5 text-center sm:text-left">
        <div
          className="footerBottomLeft flex items-center gap-5"
          style={{ display: 'flex', alignItems: 'center', gap: '20px' }}
        >
          <LanguageSwitcher />
          <p>
            &copy; {new Date().getFullYear()} {copy(" GenZee Video (")}<span className="font-mono text-slate-400">{copy("genzee.video")}</span>{copy("). All rights reserved.")}
          </p>
        </div>
        <span className="hidden sm:inline text-slate-700">•</span>
        <span className="text-slate-400">
          {copy("Engineered for creator performance, security & privacy.")}</span>
      </div>

      <div className="flex items-center gap-4 flex-wrap justify-center">
        <nav aria-label="Social media" className="flex items-center gap-2">
          {socialLinks.map(({ href, label, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 transition-colors hover:bg-[#ff7d6e] hover:text-white"
            >
              <Icon aria-hidden="true" />
            </a>
          ))}
        </nav>
        <Link href="/privacy-policy" className="hover:text-slate-300 transition-colors">
          {copy("Privacy Policy")}</Link>
        <Link href="/terms-of-service" className="hover:text-slate-300 transition-colors">
          {copy("Terms of Service")}</Link>
        <Link href="/faq" className="hover:text-slate-300 transition-colors">
          {copy("FAQ")}</Link>
        <button
          type="button"
          onClick={scrollToTop}
          className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer ml-2 bg-slate-800/80 hover:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700/80"
          title={copy("Back to top")}
        >
          <span>{copy("Top")}</span>
          <FiArrowUp className="text-[10px]" />
        </button>
      </div>
    </div>
  );
}
