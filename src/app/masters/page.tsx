import { MastersClient } from '@/components/features/MastersClient';

export const metadata = {
  title: 'Kho Ván Đấu Đại Kiện Tướng — ChessVerse',
  description: 'Xem lại và phân tích bằng Stockfish các ván đấu kinh điển của Carlsen, Kasparov, Fischer, Tal, Lê Quang Liêm.',
};

export default function MastersPage() {
  return <MastersClient />;
}
