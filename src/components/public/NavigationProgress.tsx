'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

type BarState = 'idle' | 'loading' | 'done';

export function NavigationProgress() {
  const pathname = usePathname();
  const [barState, setBarState] = useState<BarState>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Route changed → complete bar + clear link highlight
  useEffect(() => {
    document.querySelectorAll('.nav-link-active').forEach(el => el.classList.remove('nav-link-active'));
    setBarState(prev => (prev === 'idle' ? 'idle' : 'done'));
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setBarState('idle'), 500);
    return () => { if (resetTimer.current) clearTimeout(resetTimer.current); };
  }, [pathname]);

  // Click on internal link → start bar + highlight the clicked link
  useEffect(() => {
    const start = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (
        !href ||
        href.startsWith('http') ||
        href.startsWith('//') ||
        href.startsWith('tel:') ||
        href.startsWith('mailto:') ||
        href.startsWith('#')
      ) return;
      document.querySelectorAll('.nav-link-active').forEach(el => el.classList.remove('nav-link-active'));
      a.classList.add('nav-link-active');
      setBarState('loading');
    };
    document.addEventListener('click', start);
    return () => document.removeEventListener('click', start);
  }, []);

  if (barState === 'idle') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 z-[9999] h-[3px] pointer-events-none bg-[var(--accent-primary)] ${
        barState === 'loading' ? 'nav-progress-loading' : 'nav-progress-done'
      }`}
    />
  );
}
