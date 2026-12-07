import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { loginSchema } from '@/lib/validation/schemas';
import { verifyPassword, setSessionCookie, signSessionToken, DEMO_EMAIL } from '@/lib/server/auth';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`auth:login:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Quá nhiều lần đăng nhập. Vui lòng thử lại sau ${limit.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không hợp lệ.' }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
    }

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
        isDemo: user.email === DEMO_EMAIL,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: 'Lỗi đăng nhập hệ thống.' }, { status: 500 });
  }
}
