import type { Metadata } from 'next';
import { VaultClient } from '@/components/features/VaultClient';

export const metadata: Metadata = {
  title: 'Sổ Sai Lầm Cá Nhân (Spaced Repetition) — ChessVerse',
  description: 'Ôn lặp ngắt quãng kiểu Anki từ chính các nước sai lầm trong ván đấu của bạn.',
};

export default function VaultPage() {
  return <VaultClient />;
}
