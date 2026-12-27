'use client';

import { useCallback, useEffect, useState } from 'react';

export function useZenMode() {
  const [zen, setZen] = useState(false);

  const toggleZen = useCallback(() => {
    setZen((prev) => !prev);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (zen) {
      document.documentElement.setAttribute('data-zen', 'true');
    } else {
      document.documentElement.removeAttribute('data-zen');
    }
    return () => {
      document.documentElement.removeAttribute('data-zen');
    };
  }, [zen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key.toLowerCase() === 'z') {
        setZen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setZen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return { zen, setZen, toggleZen };
}
