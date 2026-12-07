import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';

describe('GET /api/health', () => {
  it('returns status ok with connected database and version', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      status: string;
      database: string;
      version: string;
      timestamp: string;
    };
    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
    expect(body.version).toBe('1.0.0');
    expect(typeof body.timestamp).toBe('string');
  });
});
