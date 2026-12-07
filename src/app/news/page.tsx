import { NewsClient } from '@/components/features/NewsClient';

export const metadata = {
  title: 'Tin Tức Cờ Vua — ChessVerse',
  description: 'Cập nhật tin tức cờ vua mới nhất từ Chess.com News và Lichess Blog với bộ lọc & tìm kiếm nhanh.',
};

export default function NewsPage() {
  return <NewsClient />;
}
