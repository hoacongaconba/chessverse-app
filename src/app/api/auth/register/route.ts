import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { registerSchema } from '@/lib/validation/schemas';
import { hashPassword, setSessionCookie, signSessionToken, DEMO_EMAIL } from '@/lib/server/auth';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`auth:register:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Quá nhiều yêu cầu. Vui lòng thử lại sau ${limit.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json({ error: firstErr || 'Dữ liệu đăng ký không hợp lệ.' }, { status: 400 });
    }

    const { name, email, password } = parsed.data;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json({ error: 'Email này đã được đăng ký.' }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        preferences: { create: {} },
      },
    });

    const token = signSessionToken({ sub: user.id, email: user.email, role: user.role });
    const response = NextResponse.json(
      {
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
      },
      { status: 201 },
    );
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: 'Không thể tạo tài khoản lúc này.' }, { status: 500 });
  }
}
