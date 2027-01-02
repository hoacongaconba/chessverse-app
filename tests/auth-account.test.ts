import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword, signSessionToken, verifySessionToken } from '@/lib/server/auth';
import { RateLimiter } from '@/lib/server/rate-limit';
import { GET as getStats } from '@/app/api/account/stats/route';
import { POST as syncGuest } from '@/app/api/account/sync/route';
import { GET as getProviders } from '@/app/api/auth/providers/route';
import { GET as startOAuth } from '@/app/api/auth/oauth/[provider]/route';
import {
  buildAuthorizeUrl,
  createPkcePair,
  getAppOrigin,
  signOAuthStateCookie,
  verifyOAuthStateCookie,
} from '@/lib/server/oauth';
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

  it('supports OAuth 2.0 + PKCE for Google, Facebook, GitHub, Discord, and zero-key Lichess', async () => {
    const provRes = await getProviders();
    expect(provRes.status).toBe(200);
    const provJson = await provRes.json();
    expect(provJson.lichess).toBe(true);
    expect(provJson.demo).toBe(true);
    expect(typeof provJson.google).toBe('boolean');
    expect(typeof provJson.facebook).toBe('boolean');
    expect(typeof provJson.github).toBe('boolean');
    expect(typeof provJson.discord).toBe('boolean');

    // PKCE S256 & tamper-proof signed state cookie
    const pkce = createPkcePair();
    expect(pkce.codeVerifier.length).toBeGreaterThanOrEqual(43);
    expect(pkce.codeChallenge).not.toBe(pkce.codeVerifier);

    const signed = signOAuthStateCookie({
      provider: 'lichess',
      state: 'abc123state',
      codeVerifier: pkce.codeVerifier,
      exp: Math.floor(Date.now() / 1000) + 300,
    });
    expect(verifyOAuthStateCookie(signed)?.provider).toBe('lichess');
    expect(verifyOAuthStateCookie(`${signed.slice(0, -4)}XXXX`)).toBeNull();

    // Lichess authorize URL works out of the box with zero secrets
    const lichessUrl = buildAuthorizeUrl(
      'lichess',
      'https://chessverse-app.vercel.app',
      'state-xyz',
      pkce.codeChallenge,
    );
    expect(lichessUrl).toContain('https://lichess.org/oauth?');
    expect(lichessUrl).toContain('code_challenge_method=S256');
    expect(lichessUrl).toContain(encodeURIComponent('https://chessverse-app.vercel.app/api/auth/oauth/lichess/callback'));

    // Route handler redirects to Lichess & sets HttpOnly cv_oauth_state cookie
    const lichessReq = new NextRequest('https://chessverse-app.vercel.app/api/auth/oauth/lichess');
    const lichessRes = await startOAuth(lichessReq, { params: Promise.resolve({ provider: 'lichess' }) });
    expect(lichessRes.status).toBe(307);
    expect(lichessRes.headers.get('location')).toContain('https://lichess.org/oauth?');
    expect(lichessRes.headers.get('set-cookie')).toContain('cv_oauth_state=');

    // Reject unknown provider with 400
    const badReq = new NextRequest('https://chessverse-app.vercel.app/api/auth/oauth/unknown');
    const badRes = await startOAuth(badReq, { params: Promise.resolve({ provider: 'unknown' }) });
    expect(badRes.status).toBe(400);

    // Regression: never emit localhost redirect_uri for public Vercel host even if NEXT_PUBLIC_APP_URL=http://localhost:3000
    const prevUrl = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
    try {
      const prodReq = new NextRequest('https://chessverse-app.vercel.app/api/auth/oauth/github', {
        headers: {
          'x-forwarded-proto': 'https',
          'x-forwarded-host': 'chessverse-app.vercel.app',
        },
      });
      expect(getAppOrigin(prodReq)).toBe('https://chessverse-app.vercel.app');
    } finally {
      process.env.NEXT_PUBLIC_APP_URL = prevUrl;
    }
  });
});
