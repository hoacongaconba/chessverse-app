'use client';

import { useEffect, useRef } from 'react';
import { MOVE_QUALITY_META, type MoveQuality } from '@/lib/chess/classifier';

export interface DisplayMove {
  san: string;
  ply: number; // 1-based
  quality?: MoveQuality;
}

interface MoveListProps {
  moves: DisplayMove[];
  currentPly: number;
  onSelectPly?: (ply: number) => void;
  maxHeightClass?: string;
}

export function MoveList({
  moves,
  currentPly,
  onSelectPly,
  maxHeightClass = 'max-h-[280px]',
}: MoveListProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentPly]);

  if (moves.length === 0) {
    return (
      <div className="text-xs text-[var(--cv-ink-muted)] py-6 text-center">
        Chưa có nước đi nào. Hãy đi nước đầu tiên trên bàn cờ.
      </div>
    );
  }

  const rows: Array<{ moveNumber: number; white?: DisplayMove; black?: DisplayMove }> = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    });
  }

  return (
    <div className={`${maxHeightClass} overflow-y-auto pr-1 space-y-0.5 font-mono text-xs tabular-nums`}>
      {rows.map((row) => (
        <div
          key={row.moveNumber}
          className="grid grid-cols-[2.25rem_1fr_1fr] items-center gap-1 rounded px-1.5 py-0.5 odd:bg-[var(--cv-surface-2)]/40"
        >
          <span className="text-[var(--cv-ink-muted)]">{row.moveNumber}.</span>
          {[row.white, row.black].map((m, idx) =>
            m ? (
              <button
                key={m.ply}
                ref={m.ply === currentPly ? activeRef : undefined}
                type="button"
                onClick={() => onSelectPly?.(m.ply)}
                className={`text-left px-2 py-1 rounded transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                  m.ply === currentPly
                    ? 'bg-[var(--cv-emerald)] text-white font-semibold'
                    : 'hover:bg-[var(--cv-surface-3)] text-[var(--cv-ink)]'
                }`}
              >
                <span>{m.san}</span>
                {m.quality && (
                  <span
                    className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1 rounded-full text-[10px] font-extrabold leading-none shadow-sm shrink-0"
                    style={{
                      backgroundColor: MOVE_QUALITY_META[m.quality].badgeBg,
                      color: MOVE_QUALITY_META[m.quality].badgeText,
                    }}
                    title={`${MOVE_QUALITY_META[m.quality].labelVi} (${MOVE_QUALITY_META[m.quality].symbol})`}
                  >
                    {MOVE_QUALITY_META[m.quality].symbol}
                  </span>
                )}
              </button>
            ) : (
              <span key={idx} />
            ),
          )}
        </div>
      ))}
    </div>
  );
}
