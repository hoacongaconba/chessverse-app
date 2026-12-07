import { NextRequest, NextResponse } from 'next/server';
import { ensureDemoUser, setSessionCookie, signSessionToken } from '@/lib/server/auth';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`auth:demo:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Vui lòng thử lại sau giây lát.' }, { status: 429 });
  }

  try {
    const user = await ensureDemoUser();
    const token = signSessionToken({ sub: user.id, email: user.email, role: user.role });
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        eloRating: user.eloRating,
        puzzleRating: user.puzzleRating,
        streakDays: user.streakDays,
        isDemo: true,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: 'Không thể khởi tạo tài khoản Demo.' }, { status: 500 });
  }
}
