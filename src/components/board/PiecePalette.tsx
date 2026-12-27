'use client';

import type { Color, PieceSymbol } from 'chess.js';
import { Eraser, Trash2 } from 'lucide-react';
import { PieceSvg } from './PieceSvg';

export type PaletteTool = { kind: 'piece'; color: Color; type: PieceSymbol } | { kind: 'erase' };

interface PiecePaletteProps {
  selected: PaletteTool;
  onSelect: (tool: PaletteTool) => void;
  onClearBoard?: () => void;
}

const PIECE_TYPES: PieceSymbol[] = ['k', 'q', 'r', 'b', 'n', 'p'];

const PIECE_TITLES: Record<PieceSymbol, string> = {
  k: 'Vua',
  q: 'Hậu',
  r: 'Xe',
  b: 'Tượng',
  n: 'Mã',
  p: 'Tốt',
};

export function PiecePalette({ selected, onSelect, onClearBoard }: PiecePaletteProps) {
  return (
    <div className="space-y-2.5">
      {(['w', 'b'] as const).map((color) => (
        <div key={color} className="space-y-1">
          <div className="text-[11px] font-medium text-[var(--cv-ink-muted)]">
            {color === 'w' ? 'Quân Trắng' : 'Quân Đen'}
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {PIECE_TYPES.map((type) => {
              const active =
                selected.kind === 'piece' && selected.color === color && selected.type === type;
              return (
                <button
                  key={`${color}-${type}`}
                  type="button"
                  onClick={() => onSelect({ kind: 'piece', color, type })}
                  title={`${PIECE_TITLES[type]} ${color === 'w' ? 'Trắng' : 'Đen'}`}
                  aria-label={`Chọn ${PIECE_TITLES[type]} ${color === 'w' ? 'Trắng' : 'Đen'}`}
                  className={`aspect-square rounded-xl p-1.5 border flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--cv-emerald)] bg-[var(--cv-emerald-soft)] ring-2 ring-[var(--cv-emerald)]/40'
                      : 'border-[var(--cv-border)] bg-[var(--cv-surface-2)] hover:border-[var(--cv-border-strong)]'
                  }`}
                >
                  <div className="w-8 h-8">
                    <PieceSvg type={type} color={color} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSelect({ kind: 'erase' })}
          className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
            selected.kind === 'erase'
              ? 'border-[var(--cv-danger)] bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]'
              : 'border-[var(--cv-border)] bg-[var(--cv-surface-2)] text-[var(--cv-ink)] hover:border-[var(--cv-border-strong)]'
          }`}
        >
          <Eraser className="w-3.5 h-3.5" />
          <span>Tẩy ô cờ</span>
        </button>
        {onClearBoard && (
          <button
            type="button"
            onClick={onClearBoard}
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[40px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa sạch bàn</span>
          </button>
        )}
      </div>
    </div>
  );
}
