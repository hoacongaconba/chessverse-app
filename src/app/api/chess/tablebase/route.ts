import { NextRequest, NextResponse } from 'next/server';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { countPieces, safeCreateGame } from '@/lib/chess/rules';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fen = searchParams.get('fen')?.trim() || '';

  if (!fen) {
    return NextResponse.json({ error: 'Thiếu tham số FEN.' }, { status: 400 });
  }

  const checked = safeCreateGame(fen);
  if (!checked.ok) {
    return NextResponse.json({ error: checked.error }, { status: 400 });
  }

  const pieces = countPieces(fen);
  if (pieces > 7) {
    return NextResponse.json({
      available: false,
      pieces,
      reason: 'Bảng tra tàn cuộc Syzygy chỉ áp dụng khi còn từ 7 quân trở xuống trên bàn cờ.',
      moves: [],
    });
  }

  try {
    const result = await serverCache.getOrFetch(
      `chess:tablebase:${fen}`,
      60 * 60_000,
      24 * 60 * 60_000,
      async () => {
        const formattedFen = fen.replace(/ /g, '_');
        const url = `https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(formattedFen)}`;
        const res = await fetchWithTimeout(url, {
          timeoutMs: 5000,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`Tablebase HTTP ${res.status}`);
        const data = (await res.json()) as {
          category?: string;
          dtm?: number | null;
          dtz?: number | null;
          moves?: Array<{
            uci: string;
            san: string;
            category: string;
            dtm: number | null;
            dtz: number | null;
          }>;
        };
        return {
          available: true,
          pieces,
          category: data.category ?? 'unknown',
          dtm: data.dtm ?? null,
          dtz: data.dtz ?? null,
          moves: (data.moves ?? []).slice(0, 8),
        };
      },
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      {
        available: false,
        pieces,
        reason: 'Tạm thời không kết nối được máy chủ Syzygy Tablebase (đang offline hoặc giới hạn tần suất).',
        moves: [],
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
