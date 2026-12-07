import { WatchClient } from '@/components/features/WatchClient';

export const metadata = {
  title: 'Trực Tiếp Lichess TV & BXH Thế Giới — ChessVerse',
  description: 'Xem thế cờ đang diễn ra trên Lichess TV và tra cứu Bảng xếp hạng Top kỳ thủ thế giới theo Bullet, Blitz, Rapid, Classical.',
};

export default function WatchPage() {
  return <WatchClient />;
}
