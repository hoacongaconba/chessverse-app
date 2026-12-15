import { Chess960Client } from '@/components/features/Chess960Client';

export const metadata = {
  title: 'Cờ 960 (Fischer Random) — ChessVerse',
  description: 'Chơi đủ 960 thế cờ khởi đầu chuẩn FIDE Scharnagl với Stockfish AI, 2 người cùng máy hoặc tạo phòng PvP Online.',
};

export default function Chess960Page() {
  return <Chess960Client />;
}
