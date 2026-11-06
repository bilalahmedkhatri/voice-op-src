'use client';

import {useCopy} from '@/i18n/copy';

import React from 'react';
import {Link} from '@/i18n/navigation';
import { FiArrowUp } from 'react-icons/fi';

import LanguageSwitcher from '@/app/components/LanguageSwitcher';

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
