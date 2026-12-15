import { RoomPlayClient } from '@/components/features/RoomPlayClient';

export const metadata = {
  title: 'Phòng Đấu Trực Tuyến — ChessVerse',
  description: 'Đấu cờ vua PvP trực tuyến theo mã phòng với đồng hồ cờ và biên bản thời gian thực.',
};

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <RoomPlayClient code={code} />;
}
