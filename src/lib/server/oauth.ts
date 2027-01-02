import crypto from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { DEMO_EMAIL, hashPassword } from './auth';
import { prisma } from './prisma';

export type OAuthProviderId = 'google' | 'facebook' | 'github' | 'discord' | 'lichess';

const OAUTH_PROVIDERS: OAuthProviderId[] = [
  'google',
  'facebook',
  'github',
  'discord',
  'lichess',
];

const OAUTH_STATE_COOKIE = 'cv_oauth_state';

interface OAuthStatePayload {
  provider: OAuthProviderId;
  state: string;
  codeVerifier: string;
  exp: number;
}

export interface OAuthProfile {
  provider: OAuthProviderId;
  providerUserId: string;
  email: string;
  name: string;
  initialElo?: number;
}

function base64Url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function getOAuthSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured with at least 32 characters in production');
  }
  return 'chessverse-local-dev-secret-change-in-production-32chars';
}

export function isOAuthProviderId(value: string): value is OAuthProviderId {
  return (OAUTH_PROVIDERS as string[]).includes(value);
}

export function isProviderConfigured(provider: OAuthProviderId): boolean {
  switch (provider) {
    case 'google':
      return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
    case 'facebook':
      return Boolean(process.env.FACEBOOK_CLIENT_ID?.trim() && process.env.FACEBOOK_CLIENT_SECRET?.trim());
    case 'github':
      return Boolean(process.env.GITHUB_CLIENT_ID?.trim() && process.env.GITHUB_CLIENT_SECRET?.trim());
    case 'discord':
      return Boolean(process.env.DISCORD_CLIENT_ID?.trim() && process.env.DISCORD_CLIENT_SECRET?.trim());
    case 'lichess':
      // Lichess supports zero-registration public PKCE OAuth2 out of the box
      return true;
  }
}

export function getPublicProviderStatus(): Record<OAuthProviderId | 'demo', boolean> {
  return {
    google: isProviderConfigured('google'),
    facebook: isProviderConfigured('facebook'),
    github: isProviderConfigured('github'),
    discord: isProviderConfigured('discord'),
    lichess: isProviderConfigured('lichess'),
    demo: true,
  };
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  return { codeVerifier, codeChallenge };
}

export function signOAuthStateCookie(payload: OAuthStatePayload): string {
  const body = base64Url(JSON.stringify(payload));
  const sig = base64Url(
    crypto.createHmac('sha256', getOAuthSigningSecret()).update(body).digest(),
  );
  return `${body}.${sig}`;
}

export function verifyOAuthStateCookie(raw: string | undefined): OAuthStatePayload | null {
  if (!raw) return null;
  try {
    const [body, sig] = raw.split('.');
    if (!body || !sig) return null;
    const expected = base64Url(
      crypto.createHmac('sha256', getOAuthSigningSecret()).update(body).digest(),
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const pad = 4 - (body.length % 4);
    const normalized = body.replace(/-/g, '+').replace(/_/g, '/') + (pad < 4 ? '='.repeat(pad) : '');
    const decoded = JSON.parse(Buffer.from(normalized, 'base64').toString('utf8')) as OAuthStatePayload;
    if (!decoded.provider || !decoded.state || !decoded.codeVerifier) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function setOAuthStateCookie(response: NextResponse, payload: OAuthStatePayload): void {
  response.cookies.set(OAUTH_STATE_COOKIE, signOAuthStateCookie(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/oauth',
    maxAge: 60 * 10,
  });
}

export function readOAuthStateCookie(request: NextRequest): OAuthStatePayload | null {
  return verifyOAuthStateCookie(request.cookies.get(OAUTH_STATE_COOKIE)?.value);
}

export function clearOAuthStateCookie(response: NextResponse): void {
  response.cookies.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/oauth',
    maxAge: 0,
  });
}

export function getAppOrigin(request: NextRequest): string {
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const host = rawHost.split(',')[0]?.trim();
  const rawProto = request.headers.get('x-forwarded-proto') || '';
  const proto = rawProto.split(',')[0]?.trim() || (host.includes('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');

  // Always trust the real public request host (Vercel prod/preview/custom domain)
  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    return `${proto}://${host}`;
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    const clean = configured.replace(/\/$/, '');
    if (process.env.NODE_ENV !== 'production' || (!clean.includes('localhost') && !clean.includes('127.0.0.1'))) {
      return clean;
    }
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`;
  }

  if (host) {
    return `${proto}://${host}`;
  }

  try {
    return new URL(request.url).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function buildAuthorizeUrl(
  provider: OAuthProviderId,
  origin: string,
  state: string,
  codeChallenge: string,
): string {
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  switch (provider) {
    case 'google': {
      const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }
    case 'facebook': {
      const params = new URLSearchParams({
        client_id: process.env.FACEBOOK_CLIENT_ID!.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email,public_profile',
        state,
      });
      return `https://www.facebook.com/v20.0/dialog/oauth?${params.toString()}`;
    }
    case 'github': {
      const params = new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID!.trim(),
        redirect_uri: redirectUri,
        scope: 'read:user user:email',
        state,
      });
      return `https://github.com/login/oauth/authorize?${params.toString()}`;
    }
    case 'discord': {
      const params = new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID!.trim(),
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'identify email',
        state,
      });
      return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
    }
    case 'lichess': {
      const clientId = process.env.LICHESS_CLIENT_ID?.trim() || 'chessverse-app.vercel.app';
      const params = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: 'preference:read',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });
      return `https://lichess.org/oauth?${params.toString()}`;
    }
  }
}

async function fetchJsonWithTimeout<T>(url: string, init: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`OAuth HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function exchangeCodeForProfile(
  provider: OAuthProviderId,
  code: string,
  origin: string,
  codeVerifier: string,
): Promise<OAuthProfile> {
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  switch (provider) {
    case 'google': {
      const token = await fetchJsonWithTimeout<{ access_token?: string }>(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
            client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
            code,
            code_verifier: codeVerifier,
            grant_type: 'authorization_code',
            redirect_uri: redirectUri,
          }),
        },
      );
      if (!token.access_token) throw new Error('Google token missing');
      const user = await fetchJsonWithTimeout<{
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
      }>('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (!user.sub || !user.email || user.email_verified === false) {
        throw new Error('Google email not verified');
      }
      return {
        provider: 'google',
        providerUserId: user.sub,
        email: user.email.trim().toLowerCase(),
        name: (user.name || user.email.split('@')[0]).trim().slice(0, 48),
      };
    }

    case 'facebook': {
      const tokenParams = new URLSearchParams({
        client_id: process.env.FACEBOOK_CLIENT_ID!.trim(),
        client_secret: process.env.FACEBOOK_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        code,
      });
      const token = await fetchJsonWithTimeout<{ access_token?: string }>(
        `https://graph.facebook.com/v20.0/oauth/access_token?${tokenParams.toString()}`,
        { method: 'GET' },
      );
      if (!token.access_token) throw new Error('Facebook token missing');
      const user = await fetchJsonWithTimeout<{ id?: string; name?: string; email?: string }>(
        `https://graph.facebook.com/v20.0/me?fields=id,name,email&access_token=${encodeURIComponent(token.access_token)}`,
        { method: 'GET' },
      );
      if (!user.id) throw new Error('Facebook user missing');
      return {
        provider: 'facebook',
        providerUserId: user.id,
        email: (user.email?.trim().toLowerCase() || `facebook_${user.id}@oauth.chessverse.local`),
        name: (user.name || 'Kỳ thủ Facebook').trim().slice(0, 48),
      };
    }

    case 'github': {
      const token = await fetchJsonWithTimeout<{ access_token?: string }>(
        'https://github.com/login/oauth/access_token',
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            client_id: process.env.GITHUB_CLIENT_ID!.trim(),
            client_secret: process.env.GITHUB_CLIENT_SECRET!.trim(),
            code,
            redirect_uri: redirectUri,
          }),
        },
      );
      if (!token.access_token) throw new Error('GitHub token missing');
      const headers = {
        Authorization: `Bearer ${token.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'ChessVerse-OAuth/1.0',
      };
      const [user, emails] = await Promise.all([
        fetchJsonWithTimeout<{ id?: number; login?: string; name?: string; email?: string }>(
          'https://api.github.com/user',
          { headers },
        ),
        fetchJsonWithTimeout<Array<{ email: string; primary: boolean; verified: boolean }>>(
          'https://api.github.com/user/emails',
          { headers },
        ).catch(() => []),
      ]);
      if (!user.id) throw new Error('GitHub user missing');
      const verifiedPrimary =
        emails.find((e) => e.primary && e.verified)?.email ||
        emails.find((e) => e.verified)?.email ||
        user.email;
      return {
        provider: 'github',
        providerUserId: String(user.id),
        email: (verifiedPrimary?.trim().toLowerCase() || `github_${user.id}@oauth.chessverse.local`),
        name: (user.name || user.login || 'Kỳ thủ GitHub').trim().slice(0, 48),
      };
    }

    case 'discord': {
      const token = await fetchJsonWithTimeout<{ access_token?: string }>(
        'https://discord.com/api/oauth2/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.DISCORD_CLIENT_ID!.trim(),
            client_secret: process.env.DISCORD_CLIENT_SECRET!.trim(),
            grant_type: 'authorization_code',
            code,
            redirect_uri: redirectUri,
          }),
        },
      );
      if (!token.access_token) throw new Error('Discord token missing');
      const user = await fetchJsonWithTimeout<{
        id?: string;
        username?: string;
        global_name?: string;
        email?: string;
        verified?: boolean;
      }>('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (!user.id) throw new Error('Discord user missing');
      const verifiedEmail = user.verified && user.email ? user.email.trim().toLowerCase() : null;
      return {
        provider: 'discord',
        providerUserId: user.id,
        email: verifiedEmail || `discord_${user.id}@oauth.chessverse.local`,
        name: (user.global_name || user.username || 'Kỳ thủ Discord').trim().slice(0, 48),
      };
    }

    case 'lichess': {
      const clientId = process.env.LICHESS_CLIENT_ID?.trim() || 'chessverse-app.vercel.app';
      const token = await fetchJsonWithTimeout<{ access_token?: string }>(
        'https://lichess.org/api/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grant_type: 'authorization_code',
            client_id: clientId,
            redirect_uri: redirectUri,
            code,
            code_verifier: codeVerifier,
          }),
        },
      );
      if (!token.access_token) throw new Error('Lichess token missing');
      const user = await fetchJsonWithTimeout<{
        id?: string;
        username?: string;
        perfs?: {
          rapid?: { rating?: number };
          blitz?: { rating?: number };
          classical?: { rating?: number };
        };
      }>('https://lichess.org/api/account', {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (!user.id || !user.username) throw new Error('Lichess account missing');
      const lichessElo =
        user.perfs?.rapid?.rating ||
        user.perfs?.blitz?.rating ||
        user.perfs?.classical?.rating ||
        1200;
      return {
        provider: 'lichess',
        providerUserId: user.id,
        email: `lichess_${user.id.toLowerCase()}@oauth.chessverse.local`,
        name: user.username.trim().slice(0, 48),
        initialElo: Math.max(400, Math.min(3200, Math.round(lichessElo))),
      };
    }
  }
}

export async function upsertOAuthUser(profile: OAuthProfile) {
  const safeEmail =
    profile.email === DEMO_EMAIL
      ? `${profile.provider}_${profile.providerUserId}@oauth.chessverse.local`
      : profile.email;

  const existing = await prisma.user.findUnique({ where: { email: safeEmail } });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { lastActiveAt: new Date() },
    });
  }

  const unguessablePassword = hashPassword(crypto.randomBytes(32).toString('hex'));
  return prisma.user.create({
    data: {
      email: safeEmail,
      name: profile.name.length >= 2 ? profile.name : 'Kỳ thủ ChessVerse',
      passwordHash: unguessablePassword,
      eloRating: profile.initialElo ?? 1200,
      puzzleRating: 1200,
      streakDays: 1,
      preferences: { create: {} },
    },
  });
}
