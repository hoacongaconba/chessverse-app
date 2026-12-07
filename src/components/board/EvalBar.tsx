'use client';

import { evalToWhiteWinPercent, formatEvalScore } from '@/lib/chess/classifier';

interface EvalBarProps {
  scoreCp: number;
  mate: number | null;
  orientation?: 'w' | 'b';
  depth?: number;
}

export function EvalBar({ scoreCp, mate, orientation = 'w', depth }: EvalBarProps) {
  const whitePct = evalToWhiteWinPercent(scoreCp, mate);
  const label = formatEvalScore(scoreCp, mate);
  const whiteAdvantage = mate !== null ? mate > 0 : scoreCp >= 0;

  return (
    <div
      className="relative w-7 sm:w-8 shrink-0 rounded-lg overflow-hidden border border-[var(--cv-border-strong)] bg-[#1b2220] flex flex-col select-none"
      aria-label={`Đánh giá thế cờ ${label}${depth ? `, độ sâu ${depth}` : ''}`}
      title={`Đánh giá: ${label}${depth ? ` (độ sâu ${depth})` : ''}`}
    >
      {/* Black section */}
      <div
        className="w-full transition-[height] duration-300 ease-out bg-[#1d2523]"
        style={{ height: `${orientation === 'w' ? 100 - whitePct : whitePct}%` }}
      />
      {/* White section */}
      <div
        className="w-full flex-1 bg-[#edf3ef]"
      />
      {/* Eval badge */}
      <span
        className={`absolute left-0 right-0 text-center font-mono text-[10px] font-bold tabular-nums px-0.5 leading-tight ${
          (orientation === 'w' && whiteAdvantage) || (orientation === 'b' && !whiteAdvantage)
            ? 'bottom-1.5 text-[#111c18]'
            : 'top-1.5 text-[#eef5f2]'
        }`}
      >
        {label}
      </span>
    </div>
  );
}
