'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { useCopy } from '@/i18n/copy';
import { Languages, Check } from 'lucide-react';

const names: Record<Locale, string> = {
  en: 'English',
  ru: 'Русский',
  pt: 'Português',
  fr: 'Français',
  es: 'Español',
  nl: 'Nederlands',
};

export interface LanguageSwitcherProps {
  className?: string;
  direction?: 'up' | 'down';
  theme?: 'dark' | 'light' | 'auto';
}

export default function LanguageSwitcher({
  className = '',
  direction = 'up',
  theme = 'auto',
}: LanguageSwitcherProps) {
  const copy = useCopy();
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (nextLocale: Locale) => {
    setIsOpen(false);
    if (nextLocale === locale) return;
    router.replace(`${pathname}${window.location.search}${window.location.hash}`, {
      locale: nextLocale,
      scroll: false,
    });
  };

  const activeName = names[locale] || names['en'];

  return (
    <div
      ref={containerRef}
      className="relative inline-block text-left"
      style={{ position: 'relative', display: 'inline-block' }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={copy('Language')}
        className={`inline-flex items-center text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
          theme === 'light'
            ? 'text-slate-600 hover:text-slate-900'
            : theme === 'dark'
            ? 'text-slate-400 hover:text-slate-200'
            : 'text-slate-400 hover:text-slate-200'
        } ${className}`}
        style={{
          background: 'transparent',
          border: 'none',
          padding: '4px 0',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7.5px',
          cursor: 'pointer',
        }}
      >
        <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{activeName}</span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={copy('Language')}
          style={{
            position: 'absolute',
            ...(direction === 'up'
              ? { bottom: 'calc(100% + 8px)' }
              : { top: 'calc(100% + 8px)' }),
            left: 0,
            backgroundColor: '#ffffff',
            border: '1px solid #e2e4e9',
            borderRadius: '12px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08)',
            zIndex: 60,
            minWidth: '160px',
            padding: '6px',
          }}
        >
          {routing.locales.map((value) => {
            const isSelected = value === locale;
            return (
              <button
                key={value}
                type="button"
                role="option"
                aria-selected={isSelected}
                lang={value === 'pt' ? 'pt-PT' : value}
                onClick={() => handleSelect(value)}
                className={`w-full flex items-center justify-between text-left rounded-lg transition-colors cursor-pointer text-xs ${
                  isSelected
                    ? 'font-semibold text-slate-900'
                    : 'font-normal text-slate-700'
                }`}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: isSelected ? '#f4f5f7' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f4f5f7';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = isSelected ? '#f4f5f7' : 'transparent';
                }}
              >
                <span>{names[value]}</span>
                {isSelected && (
                  <Check
                    className="w-3.5 h-3.5 text-[#ff7d6e] shrink-0"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
