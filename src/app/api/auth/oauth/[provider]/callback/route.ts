import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookie, signSessionToken } from '@/lib/server/auth';
import {
  clearOAuthStateCookie,
  exchangeCodeForProfile,
  getAppOrigin,
  isOAuthProviderId,
  isProviderConfigured,
  readOAuthStateCookie,
  upsertOAuthUser,
} from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider } = await context.params;
  const origin = getAppOrigin(request);

  if (!isOAuthProviderId(provider) || !isProviderConfigured(provider)) {
    const res = NextResponse.redirect(new URL('/login?oauth_error=invalid_provider', origin));
    clearOAuthStateCookie(res);
    return res;
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get('error')) {
    const res = NextResponse.redirect(new URL(`/login?oauth_error=cancelled&provider=${provider}`, origin));
    clearOAuthStateCookie(res);
    return res;
  }

  const code = searchParams.get('code')?.trim();
  const returnedState = searchParams.get('state')?.trim();
  const stored = readOAuthStateCookie(request);

  if (!code || !returnedState || !stored || stored.provider !== provider) {
    const res = NextResponse.redirect(new URL(`/login?oauth_error=invalid_state&provider=${provider}`, origin));
    clearOAuthStateCookie(res);
    return res;
  }

  const a = Buffer.from(returnedState);
  const b = Buffer.from(stored.state);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    const res = NextResponse.redirect(new URL(`/login?oauth_error=invalid_state&provider=${provider}`, origin));
    clearOAuthStateCookie(res);
    return res;
  }

  try {
    const profile = await exchangeCodeForProfile(provider, code, origin, stored.codeVerifier);
    const user = await upsertOAuthUser(profile);
    const token = signSessionToken({ sub: user.id, email: user.email, role: user.role });

    const res = NextResponse.redirect(new URL(`/account?oauth=ok&provider=${provider}`, origin));
    clearOAuthStateCookie(res);
    setSessionCookie(res, token);
    return res;
  } catch {
    const res = NextResponse.redirect(new URL(`/login?oauth_error=exchange_failed&provider=${provider}`, origin));
    clearOAuthStateCookie(res);
    return res;
  }
}
