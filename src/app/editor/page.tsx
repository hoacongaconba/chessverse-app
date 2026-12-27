import type { Metadata } from 'next';
import { EditorClient } from '@/components/features/EditorClient';

export const metadata: Metadata = {
  title: 'Bàn Xếp Quân Tự Do (Board Editor) — ChessVerse',
  description: 'Tự xếp mọi thế cờ vua, kiểm tra luật hợp lệ và gửi thẳng sang phân tích Stockfish, đấu Bot hoặc Sổ Sai Lầm.',
};

export default function EditorPage() {
  return <EditorClient />;
}
