import { RegisterClient } from '@/components/features/RegisterClient';

export const metadata = {
  title: 'Đăng Ký — ChessVerse',
  description: 'Tạo tài khoản ChessVerse miễn phí để lưu Elo, ván đấu và tiến độ học tập.',
};

export default function RegisterPage() {
  return <RegisterClient />;
}
