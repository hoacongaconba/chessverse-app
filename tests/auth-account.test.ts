import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from '@/lib/server/auth';
import { RateLimiter } from '@/lib/server/rate-limit';
import { GET as getStats } from '@/app/api/account/stats/route';
import { POST as syncGuest } from '@/app/api/account/sync/route';
import { NextRequest } from 'next/server';

describe('OWASP Auth, Session Security & Account Guardrails', () => {
  it('hashes and verifies passwords with per-user salt and rejects wrong passwords', () => {
    const h1 = hashPassword('ChessMaster@2026');
    const h2 = hashPassword('ChessMaster@2026');
    expect(h1).not.toBe(h2); // unique random salt
    expect(verifyPassword('ChessMaster@2026', h1)).toBe(true);
    expect(verifyPassword('WrongPass@2026', h1)).toBe(false);
  });

  it('signs, verifies, and rejects tampered JWT session tokens', () => {
    const token = signSessionToken({ sub: 'user-123', email: 'test@chessverse.local', role: 'USER' });
    const verified = verifySessionToken(token);
    expect(verified?.sub).toBe('user-123');
    expect(verified?.email).toBe('test@chessverse.local');

    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it('enforces sliding-window rate limits cleanly', () => {
    const limiter = new RateLimiter(50);
    expect(limiter.check('ip:1', 2, 60_000).allowed).toBe(true);
    expect(limiter.check('ip:1', 2, 60_000).allowed).toBe(true);
    const blocked = limiter.check('ip:1', 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it('returns 401 for unauthenticated /api/account/stats and blocks demo sync with 403', async () => {
    const unauthReq = new NextRequest('http://localhost:3000/api/account/stats');
    const unauthRes = await getStats(unauthReq);
    expect(unauthRes.status).toBe(401);

    const demoToken = signSessionToken({
      sub: 'demo-user-id',
      email: 'demo@chessverse.local',
      role: 'USER',
    });
    const syncReq = new NextRequest('http://localhost:3000/api/account/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `cv_session=${demoToken}`,
      },
      body: JSON.stringify({ solvedPuzzles: ['cv-mate-01'], completedLessons: [], games: [] }),
    });
    const syncRes = await syncGuest(syncReq);
    expect(syncRes.status).toBe(403);
  });
});
