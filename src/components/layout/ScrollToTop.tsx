'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Resets window scroll position on App Router navigation so mobile/desktop users
 * never land mid-page after switching between hubs, boards, and articles.
 */
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname]);

  return null;
}
