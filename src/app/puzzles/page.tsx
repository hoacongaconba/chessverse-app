import { PuzzlesClient } from '@/components/features/PuzzlesClient';

export const metadata = {
  title: 'Giải Đố Chiến Thuật & Puzzle Rush — ChessVerse',
  description: 'Giải câu đố Lichess mỗi ngày, kho 24+ bài chiến thuật lọc theo Elo & chủ đề và chế độ Puzzle Rush 3 phút.',
};

export default function PuzzlesPage() {
  return <PuzzlesClient />;
}
