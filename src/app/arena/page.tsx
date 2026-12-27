import type { Metadata } from 'next';
import { ArenaClient } from '@/components/features/ArenaClient';

export const metadata: Metadata = {
  title: 'Đấu Trường Cờ Mù & Trí Nhớ Thế Cờ — ChessVerse',
  description: 'Rèn trí nhớ bàn cờ 5 giây và thách đấu Cờ Mù (Blindfold Chess) cùng 8 Bot Stockfish.',
};

export default function ArenaPage() {
  return <ArenaClient />;
}
