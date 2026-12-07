import { Suspense } from 'react';
import { PlayClient } from '@/components/features/PlayClient';

export const metadata = {
  title: 'Chơi Cờ Vua — ChessVerse',
  description: 'Đấu với 8 cấp Bot Stockfish WASM từ 450 đến 2850 Elo hoặc chơi 2 người trực tiếp.',
};

export default function PlayPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-6 text-sm text-[var(--cv-ink-muted)]">Đang chuẩn bị bàn cờ...</div>}>
      <PlayClient />
    </Suspense>
  );
}
