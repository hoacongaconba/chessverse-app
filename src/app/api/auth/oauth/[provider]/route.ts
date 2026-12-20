import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  buildAuthorizeUrl,
  createPkcePair,
  getAppOrigin,
  isOAuthProviderId,
  isProviderConfigured,
  setOAuthStateCookie,
} from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider } = await context.params;
  if (!isOAuthProviderId(provider)) {
    return NextResponse.json({ error: 'Nhà cung cấp đăng nhập không được hỗ trợ.' }, { status: 400 });
  }

  const origin = getAppOrigin(request);
  if (!isProviderConfigured(provider)) {
    return NextResponse.redirect(new URL(`/login?oauth_error=not_configured&provider=${provider}`, origin));
  }

  const state = crypto.randomBytes(16).toString('hex');
  const { codeVerifier, codeChallenge } = createPkcePair();
  const authorizeUrl = buildAuthorizeUrl(provider, origin, state, codeChallenge);

  const response = NextResponse.redirect(authorizeUrl);
  setOAuthStateCookie(response, {
    provider,
    state,
    codeVerifier,
    exp: Math.floor(Date.now() / 1000) + 60 * 10,
  });

  return response;
}
