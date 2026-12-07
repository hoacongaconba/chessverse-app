'use client';

import { useEffect, useRef, useState } from 'react';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

function buildFallbackDataUri(label: string): string {
  const safe = label.slice(0, 32).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0e1b16"/>
        <stop offset="100%" stop-color="#19342a"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <g opacity="0.14" fill="#10b981">
      <rect x="40" y="40" width="44" height="44"/><rect x="128" y="40" width="44" height="44"/>
      <rect x="84" y="84" width="44" height="44"/><rect x="172" y="84" width="44" height="44"/>
      <rect x="460" y="220" width="44" height="44"/><rect x="548" y="220" width="44" height="44"/>
      <rect x="504" y="264" width="44" height="44"/>
    </g>
    <text x="320" y="190" fill="#eef5f2" font-family="system-ui, sans-serif" font-size="24" font-weight="600" text-anchor="middle">${safe || 'ChessVerse'}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function SmartImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel = 'ChessVerse',
}: SmartImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(!src);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(!src);
    setLoaded(false);
    if (!src) return;

    const timer = setTimeout(() => {
      const img = imgRef.current;
      if (img && (!img.complete || img.naturalWidth <= 20)) {
        setFailed(true);
      }
    }, 6000);

    return () => clearTimeout(timer);
  }, [src]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth <= 20 || (img.naturalWidth === 120 && img.naturalHeight === 90)) {
        setFailed(true);
      } else {
        setLoaded(true);
      }
    }
  }, [src]);

  const effectiveSrc = !failed && src ? src : buildFallbackDataUri(fallbackLabel || alt);

  return (
    <img
      ref={imgRef}
      src={effectiveSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        const el = e.currentTarget;
        if (!failed && (el.naturalWidth <= 20 || (el.naturalWidth === 120 && el.naturalHeight === 90))) {
          setFailed(true);
          return;
        }
        setLoaded(true);
      }}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-200 ${loaded || failed ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
