import { TournamentsClient } from '@/components/features/TournamentsClient';

export const metadata = {
  title: 'Giải Đấu Swiss — ChessVerse',
  description: 'Tạo giải đấu hệ Thụy Sĩ chuẩn FIDE (4–32 kỳ thủ), ghép cặp tự động, tính Buchholz/SB và thi đấu trực tiếp trên bàn cờ.',
};

export default function TournamentsPage() {
  return <TournamentsClient />;
}
