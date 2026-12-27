'use client';

import {useCopy, copyData} from '@/i18n/copy';

import React from 'react';
import {Link} from '@/i18n/navigation';
import {
  FaFacebookF,
  FaHeart,
  FaInstagram,
  FaLinkedinIn,
  FaYoutube,
} from 'react-icons/fa';
import LanguageSwitcher from '@/app/components/LanguageSwitcher';

const footerLinks = [
  { href: '/about-us', text: 'About Us' },
  { href: '/contact-us', text: 'Contact Us' },
  { href: '/faq', text: 'FAQ' },
  { href: '/terms-of-service', text: 'Terms of Service' },
  { href: '/privacy-policy', text: 'Privacy Policy' },
  { href: '/blog', text: 'Blog' },
];

const socialLinks = [
  { href: 'https://www.facebook.com/profile.php?id=61597889530751', label: 'Facebook', icon: FaFacebookF },
  { href: 'https://www.instagram.com/', label: 'Instagram', icon: FaInstagram },
  { href: 'https://www.linkedin.com/company/genzee-video/', label: 'LinkedIn', icon: FaLinkedinIn },
  { href: 'https://www.youtube.com/', label: 'YouTube', icon: FaYoutube },
];

export default function Footer() {
  const copy = useCopy();
  const localized_footerLinks = copyData(footerLinks, copy);

  return (
    <footer className="w-full text-center py-8 px-4 text-xs sm:text-sm text-slate-500 bg-white/60 border-t border-slate-200/80 backdrop-blur-xs">
      <div className="max-w-4xl mx-auto flex flex-col items-center gap-4">
        {/* Navigation links */}
        <nav className="flex justify-center gap-4 sm:gap-6 flex-wrap">
          {localized_footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-slate-600 hover:text-[#c83a2a] font-medium transition-colors cursor-pointer"
            >
              {link.text}
            </Link>
          ))}
        </nav>

        {/* Social links */}
        <nav aria-label="Social media" className="flex items-center justify-center gap-3">
          {socialLinks.map(({ href, label, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff7d6e]/10 text-[#c83a2a] transition-colors hover:bg-[#ff7d6e] hover:text-white"
            >
              <Icon aria-hidden="true" />
            </a>
          ))}
        </nav>

        {/* Branding & credits */}
        <div className="flex flex-col items-center gap-1.5 text-xs text-slate-400">
          <p className="flex items-center gap-1.5 justify-center">
            <span>{copy("Made with")}</span>
            <FaHeart className="text-[#ff7d6e] text-xs" />
            <span>{copy("using")}</span>
            <a
              href="https://www.azeemlab.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-700 hover:text-[#c83a2a] transition-colors"
            >
              {copy("AzeemLAB API")}</a>
          </p>
          <div className="footerBottomLeft flex items-center gap-5" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <LanguageSwitcher theme="light" />
            <p>&copy; {new Date().getFullYear()} {copy(" GenZee Video (")}<a href="https://www.genzee.video" className="hover:text-slate-600 transition-colors">{copy("genzee.video")}</a>{copy("). All rights reserved.")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
