'use client';

import type { Color, PieceSymbol } from 'chess.js';
import { PieceSvg } from './PieceSvg';

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: Exclude<PieceSymbol, 'p' | 'k'>) => void;
  onCancel: () => void;
}

const CHOICES: Array<{ piece: Exclude<PieceSymbol, 'p' | 'k'>; label: string }> = [
  { piece: 'q', label: 'Hậu' },
  { piece: 'r', label: 'Xe' },
  { piece: 'b', label: 'Tượng' },
  { piece: 'n', label: 'Mã' },
];

export function PromotionModal({ color, onSelect, onCancel }: PromotionModalProps) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center rounded-xl"
      style={{ backgroundColor: 'var(--cv-scrim)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Chọn quân phong cấp"
    >
      <div className="cv-panel rounded-xl p-4 w-[280px] text-center">
        <h3 className="text-sm font-semibold mb-3">Chọn quân phong cấp</h3>
        <div className="grid grid-cols-4 gap-2 mb-3">
          {CHOICES.map(({ piece, label }) => (
            <button
              key={piece}
              type="button"
              onClick={() => onSelect(piece)}
              className="cv-panel-subtle rounded-lg p-2 flex flex-col items-center justify-center min-h-[60px] hover:border-[var(--cv-emerald)] transition-colors cursor-pointer"
              aria-label={`Phong ${label}`}
            >
              <div className="w-9 h-9">
                <PieceSvg type={piece} color={color} />
              </div>
              <span className="text-[11px] mt-1 text-[var(--cv-ink-muted)]">{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-[var(--cv-ink-muted)] hover:text-[var(--cv-ink)] px-3 py-1.5 cursor-pointer"
        >
          Hủy nước đi
        </button>
      </div>
    </div>
  );
}
