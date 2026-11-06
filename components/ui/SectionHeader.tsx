import React from 'react';

interface SectionHeaderProps {
  title: string;
  children?: React.ReactNode;
}

export default function SectionHeader({ title, children }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
      <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{title}</h2>
      {children && (
        <div className="flex flex-wrap items-center gap-2">
          {children}
        </div>
      )}
    </div>
  );
}
