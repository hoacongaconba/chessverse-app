import { NextRequest, NextResponse } from 'next/server';
import { aiCoachSchema } from '@/lib/validation/schemas';
import { generateGroundedCoachReply } from '@/lib/server/coach';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`ai:coach:${ip}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Bạn hỏi hơi nhanh — vui lòng chờ ${limit.retryAfterSec}s rồi thử lại nhé.` },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = aiCoachSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || 'Câu hỏi không hợp lệ.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const result = await generateGroundedCoachReply(parsed.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Huấn luyện viên AI tạm thời bận. Vui lòng thử lại sau.' },
      { status: 500 },
    );
  }
}
