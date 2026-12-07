import { OpeningsClient } from '@/components/features/OpeningsClient';

export const metadata = {
  title: 'Thư Viện Khai Cuộc ECO — ChessVerse',
  description: 'Khám phá cây khai cuộc ECO A00–E99 kèm số liệu Thắng/Hòa/Thua thực chiến của các Đại kiện tướng.',
};

export default function OpeningsPage() {
  return <OpeningsClient />;
}
