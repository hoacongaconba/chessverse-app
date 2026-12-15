import { RoomsLobbyClient } from '@/components/features/RoomsLobbyClient';

export const metadata = {
  title: 'Phòng Đấu PvP Online — ChessVerse',
  description: 'Tạo phòng đấu cờ vua online mã 6 ký tự, chia sẻ link mời bạn bè, hỗ trợ Cờ 960 và chế độ Khán giả.',
};

export default function RoomsPage() {
  return <RoomsLobbyClient />;
}
