import { AccountClient } from '@/components/features/AccountClient';

export const metadata = {
  title: 'Hồ Sơ & Thống Kê — ChessVerse',
  description: 'Theo dõi Elo, lịch sử ván cờ, đồng bộ dữ liệu và tùy chỉnh bàn cờ của bạn.',
};

export default function AccountPage() {
  return <AccountClient />;
}
