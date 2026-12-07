import { Suspense } from 'react';
import { AnalysisClient } from '@/components/features/AnalysisClient';

export const metadata = {
  title: 'Bàn Cờ Phân Tích Stockfish & Tablebase — ChessVerse',
  description: 'Phân tích ván cờ chuyên sâu với Stockfish WASM, Eval Bar, MultiPV Top 3, PGN/FEN và Syzygy Tablebase.',
};

export default function AnalysisPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-6 text-sm text-[var(--cv-ink-muted)]">Đang khởi tạo bàn cờ phân tích...</div>}>
      <AnalysisClient />
    </Suspense>
  );
}
