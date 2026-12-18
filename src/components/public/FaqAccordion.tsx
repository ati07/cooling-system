'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function FaqAccordion({
  items,
}: {
  items: Array<{ id?: string; category?: string; question: string; answer: string }>;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[var(--border-subtle)] rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.id || item.question} className="px-5 sm:px-6">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="w-full py-4 sm:py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm sm:text-base font-medium text-[var(--text-primary)]">{item.question}</span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--text-secondary)] shrink-0 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-[var(--accent-secondary)]' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="pb-5 pr-8 text-sm text-[var(--text-secondary)] leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
