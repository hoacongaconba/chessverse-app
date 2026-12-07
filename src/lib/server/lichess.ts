const USER_AGENT = 'ChessVerse/1.0 (https://chessverse.local; educational-chess-platform)';

export async function fetchWithTimeout(
  url: string,
  options: { timeoutMs?: number; headers?: Record<string, string> } = {},
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 6000);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        ...(options.headers ?? {}),
      },
      cache: 'no-store',
    });
  } finally {
    clearTimeout(timeout);
  }
}
