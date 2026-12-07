import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { generateGroundedCoachReply } from '@/lib/server/coach';
import { POST as postCoach } from '@/app/api/ai/coach/route';
import { NextRequest } from 'next/server';

describe('Grounded Vietnamese AI Chess Coach', () => {
  it('returns Vietnamese analysis with 100% legal recommended move verified by chess.js', async () => {
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const reply = await generateGroundedCoachReply({
      message: 'Gợi ý nước đi tốt nhất cho tôi ở thế cờ này',
      fen,
      movesSan: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'],
    });

    expect(reply.replyVi.length).toBeGreaterThan(30);
    expect(reply.suggestedMoveUci).toBe('h5f7');
    expect(reply.suggestedMoveSan).toBe('Qxf7#');

    const chess = new Chess(fen);
    expect(
      chess.move({
        from: reply.suggestedMoveUci!.slice(0, 2),
        to: reply.suggestedMoveUci!.slice(2, 4),
      }),
    ).not.toBeNull();
  });

  it('handles malformed FEN safely and validates request payload on POST /api/ai/coach', async () => {
    const safeReply = await generateGroundedCoachReply({
      message: 'Khai cuộc nào tốt cho người mới?',
      fen: 'broken-fen-string',
    });
    expect(safeReply.replyVi.length).toBeGreaterThan(20);

    const badReq = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    });
    const badRes = await postCoach(badReq);
    expect(badRes.status).toBe(400);
  });
});
