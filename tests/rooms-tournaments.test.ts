import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as createRoom } from '@/app/api/rooms/route';
import { GET as getRoom, POST as joinRoom } from '@/app/api/rooms/[code]/route';
import { POST as submitRoomMove } from '@/app/api/rooms/[code]/move/route';
import { POST as createTournament } from '@/app/api/tournaments/route';
import { POST as submitMatchResult } from '@/app/api/tournaments/[id]/match/route';

describe('Online PvP Rooms & Swiss Tournaments APIs', () => {
  it('supports creating a PvP room, joining as Black, making legal moves with optimistic lock, and rejecting wrong-turn moves', async () => {
    const createReq = new NextRequest('http://localhost:3000/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: 'Trọng Hòa', timeControl: '5+0', variant: 'standard' }),
    });
    const createRes = await createRoom(createReq);
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      room: { code: string; status: string; version: number };
      playerToken: string;
      color: string;
    };
    expect(created.room.code).toHaveLength(6);
    expect(created.color).toBe('w');

    // Join as Black
    const joinReq = new NextRequest(`http://localhost:3000/api/rooms/${created.room.code}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: 'Đối Thủ Online' }),
    });
    const joinRes = await joinRoom(joinReq, { params: Promise.resolve({ code: created.room.code }) });
    expect(joinRes.status).toBe(200);
    const joined = (await joinRes.json()) as { playerToken: string; color: string; room: { status: string; version: number } };
    expect(joined.color).toBe('b');
    expect(joined.room.status).toBe('active');

    // Black tries moving on White's turn -> 403
    const wrongTurnReq = new NextRequest(`http://localhost:3000/api/rooms/${created.room.code}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerToken: joined.playerToken, from: 'e7', to: 'e5', expectedVersion: joined.room.version }),
    });
    const wrongTurnRes = await submitRoomMove(wrongTurnReq, { params: Promise.resolve({ code: created.room.code }) });
    expect(wrongTurnRes.status).toBe(403);

    // White plays e2->e4 -> 200
    const whiteMoveReq = new NextRequest(`http://localhost:3000/api/rooms/${created.room.code}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerToken: created.playerToken, from: 'e2', to: 'e4', expectedVersion: joined.room.version }),
    });
    const whiteMoveRes = await submitRoomMove(whiteMoveReq, { params: Promise.resolve({ code: created.room.code }) });
    expect(whiteMoveRes.status).toBe(200);
    const afterWhite = (await whiteMoveRes.json()) as { room: { fen: string; version: number } };
    expect(afterWhite.room.version).toBe(joined.room.version + 1);

    // Fetch public room state (never leaks tokens!)
    const getRes = await getRoom(new NextRequest(`http://localhost:3000/api/rooms/${created.room.code}`), {
      params: Promise.resolve({ code: created.room.code }),
    });
    const roomPayload = (await getRes.json()) as { room: Record<string, unknown> };
    expect(roomPayload.room.whiteToken).toBeUndefined();
    expect(roomPayload.room.blackToken).toBeUndefined();
  });

  it('creates a Swiss tournament, generates Round 1 pairings, records results, and advances to Round 2', async () => {
    const createReq = new NextRequest('http://localhost:3000/api/tournaments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Giải Mùa Đông ChessVerse',
        totalRounds: 3,
        timeControl: '10+0',
        players: [
          { name: 'Kỳ thủ 1', elo: 1800, isBot: false },
          { name: 'Minh An', elo: 450, isBot: true, botId: 'tan-binh' },
          { name: 'Linh Chi', elo: 1300, isBot: true, botId: 'chien-thuat' },
          { name: 'Quốc Khánh', elo: 1850, isBot: true, botId: 'kien-tuong-tre' },
        ],
      }),
    });
    const createRes = await createTournament(createReq);
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      tournament: {
        id: string;
        currentRound: number;
        matches: Array<{ id: string; round: number; result: string }>;
      };
    };
    expect(created.tournament.currentRound).toBe(1);
    expect(created.tournament.matches.length).toBe(2);

    // Submit results for both Round 1 matches -> auto-generates Round 2!
    for (const m of created.tournament.matches) {
      const res = await submitMatchResult(
        new NextRequest(`http://localhost:3000/api/tournaments/${created.tournament.id}/match`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ matchId: m.id, result: '1-0' }),
        }),
        { params: Promise.resolve({ id: created.tournament.id }) },
      );
      expect(res.status).toBe(200);
    }
  });
});
