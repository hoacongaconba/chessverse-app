import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { NextRequest } from 'next/server';
import {
  applySpacedRepetitionResult,
  createBlunderCard,
  createBlunderFingerprint,
  getDueBlunderCards,
  mergeBlunderCards,
} from '@/lib/chess/blunder-vault';
import { analyzeThreatRadar, buildNullMoveFen } from '@/lib/chess/threat-radar';
import {
  EDITOR_PRESETS,
  buildFenFromSetup,
  parseFenToSetup,
  validateEditorPosition,
} from '@/lib/chess/board-editor';
import { MEMORY_POSITIONS, gradeMemoryReconstruction } from '@/lib/chess/memory-arena';
import { isPseudoLegalPremove } from '@/lib/chess/rules';
import { GET as getBlunders, POST as postBlunders } from '@/app/api/account/blunders/route';
import { PATCH as patchBlunder, DELETE as deleteBlunder } from '@/app/api/account/blunders/[id]/route';
import { prisma } from '@/lib/server/prisma';
import { hashPassword, signSessionToken } from '@/lib/server/auth';

describe('ChessVerse v3.0 Phase 1 — Core Training & Arena Modules', () => {
  it('handles Spaced Repetition intervals, deduplication, and due queue in Blunder Vault', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
    const fenSamePosDiffClock = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 9 12';
    expect(createBlunderFingerprint(fen, 'f1b5')).toBe(createBlunderFingerprint(fenSamePosDiffClock, 'F1B5'));

    const now = Date.UTC(2026, 11, 27, 8, 0, 0);
    const card = createBlunderCard({
      fenBefore: fen,
      moverColor: 'w',
      playedSan: 'h3',
      playedQuality: 'blunder',
      bestMoveUci: 'f1b5',
      bestMoveSan: 'Bb5',
      cpLoss: 290,
      nowMs: now,
    });
    expect(card.box).toBe(0);
    expect(getDueBlunderCards([card], now)).toHaveLength(1);

    const solved1 = applySpacedRepetitionResult(card, true, now);
    expect(solved1.box).toBe(1);
    expect(solved1.solvedCount).toBe(1);
    expect(getDueBlunderCards([solved1], now + 1000)).toHaveLength(0);
    expect(getDueBlunderCards([solved1], now + 2 * 86_400_000)).toHaveLength(1);

    const failed = applySpacedRepetitionResult(solved1, false, now + 2 * 86_400_000);
    expect(failed.box).toBe(0);
    expect(getDueBlunderCards([failed], now + 2 * 86_400_000)).toHaveLength(1);

    const merged = mergeBlunderCards([card], [solved1]);
    expect(merged).toHaveLength(1);
    expect(merged[0].box).toBe(1);
  });

  it('computes Threat Radar control map, hanging pieces, and safe null-move FEN', () => {
    // Black knight on e5 is undefended and attacked by White rook on e1
    const hangingFen = '4k3/8/8/4n3/8/8/8/4R1K1 w - - 0 1';
    const radar = analyzeThreatRadar(hangingFen);
    expect(radar).not.toBeNull();
    expect(radar!.controlMap.e5.white).toBeGreaterThanOrEqual(1);
    expect(radar!.hangingPieces.some((h) => h.square === 'e5' && h.color === 'b')).toBe(true);

    // Null move flips turn cleanly when not in check
    const nullMove = buildNullMoveFen(hangingFen);
    expect(nullMove).not.toBeNull();
    expect(nullMove!.split(' ')[1]).toBe('b');

    // Null move MUST return null when the side to move is in check (cannot skip getting out of check)
    const inCheckFen = '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1';
    expect(buildNullMoveFen(inCheckFen)).toBeNull();
  });

  it('validates Board Editor FENs strictly and rejects illegal king/pawn/check setups', () => {
    for (const preset of EDITOR_PRESETS) {
      expect(validateEditorPosition(preset.fen).valid).toBe(true);
    }

    // Roundtrip buildFenFromSetup
    const setup = parseFenToSetup(EDITOR_PRESETS[0].fen);
    expect(buildFenFromSetup(setup.board, setup.turn, setup.castling, setup.enPassant)).toBe(
      EDITOR_PRESETS[0].fen,
    );

    // Missing white king
    expect(validateEditorPosition('4k3/8/8/8/8/8/8/8 w - - 0 1').valid).toBe(false);
    // Pawn on rank 8
    expect(validateEditorPosition('P3k3/8/8/8/8/8/8/4K3 w - - 0 1').valid).toBe(false);
    // Side NOT to move (black) is already in check
    expect(validateEditorPosition('4k3/4R3/8/8/8/8/8/4K3 w - - 0 1').valid).toBe(false);
  });

  it('verifies all 18 Memory Arena positions are legal FENs and grades reconstructions accurately', () => {
    expect(MEMORY_POSITIONS).toHaveLength(18);
    for (const pos of MEMORY_POSITIONS) {
      expect(() => new Chess(pos.fen)).not.toThrow();
    }

    const target = MEMORY_POSITIONS[0];
    const perfectBoard = parseFenToSetup(target.fen).board;
    const perfectGrade = gradeMemoryReconstruction(target.fen, perfectBoard);
    expect(perfectGrade.scorePercent).toBe(100);
    expect(perfectGrade.missingSquares).toHaveLength(0);
    expect(perfectGrade.extraSquares).toHaveLength(0);

    const emptyGrade = gradeMemoryReconstruction(target.fen, {});
    expect(emptyGrade.scorePercent).toBe(0);
    expect(emptyGrade.missingSquares.length).toBe(perfectGrade.totalTargetPieces);
  });

  it('validates pseudo-legal premove geometry accurately', () => {
    expect(isPseudoLegalPremove('n', 'w', 'g1', 'f3')).toBe(true);
    expect(isPseudoLegalPremove('n', 'w', 'g1', 'g3')).toBe(false);
    expect(isPseudoLegalPremove('p', 'w', 'e2', 'e4')).toBe(true);
    expect(isPseudoLegalPremove('p', 'w', 'e2', 'd3')).toBe(true); // diagonal capture premove
    expect(isPseudoLegalPremove('p', 'w', 'e3', 'e5')).toBe(false);
    expect(isPseudoLegalPremove('k', 'w', 'e1', 'g1')).toBe(true); // castling premove
    expect(isPseudoLegalPremove('b', 'b', 'f8', 'c5')).toBe(true);
    expect(isPseudoLegalPremove('r', 'b', 'a8', 'h1')).toBe(false);
  });

  it('enforces auth (401) and anti-IDOR (404) on /api/account/blunders endpoints', async () => {
    const unauth = await getBlunders(new NextRequest('http://localhost:3000/api/account/blunders'));
    expect(unauth.status).toBe(401);

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const u1 = await prisma.user.create({
      data: { email: `vault1-${suffix}@test.local`, name: 'Vault One', passwordHash: hashPassword('Test@1234') },
    });
    const u2 = await prisma.user.create({
      data: { email: `vault2-${suffix}@test.local`, name: 'Vault Two', passwordHash: hashPassword('Test@1234') },
    });

    try {
      const tok1 = signSessionToken({ sub: u1.id, email: u1.email, role: u1.role });
      const tok2 = signSessionToken({ sub: u2.id, email: u2.email, role: u2.role });

      const createRes = await postBlunders(
        new NextRequest('http://localhost:3000/api/account/blunders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: `cv_session=${tok1}` },
          body: JSON.stringify({
            fenBefore: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
            moverColor: 'w',
            playedSan: 'h3',
            playedQuality: 'blunder',
            bestMoveUci: 'f1b5',
            bestMoveSan: 'Bb5',
            cpLoss: 260,
          }),
        }),
      );
      expect(createRes.status).toBe(201);
      const createdJson = await createRes.json();
      const cardId = createdJson.cards[0].id as string;

      // User 2 MUST NOT be able to patch or delete User 1's card (anti-IDOR)
      const crossPatch = await patchBlunder(
        new NextRequest(`http://localhost:3000/api/account/blunders/${cardId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: `cv_session=${tok2}` },
          body: JSON.stringify({ solvedCleanly: true }),
        }),
        { params: Promise.resolve({ id: cardId }) },
      );
      expect(crossPatch.status).toBe(404);

      const crossDel = await deleteBlunder(
        new NextRequest(`http://localhost:3000/api/account/blunders/${cardId}`, {
          method: 'DELETE',
          headers: { Cookie: `cv_session=${tok2}` },
        }),
        { params: Promise.resolve({ id: cardId }) },
      );
      expect(crossDel.status).toBe(404);

      // Owner can review and delete cleanly
      const ownPatch = await patchBlunder(
        new NextRequest(`http://localhost:3000/api/account/blunders/${cardId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: `cv_session=${tok1}` },
          body: JSON.stringify({ solvedCleanly: true }),
        }),
        { params: Promise.resolve({ id: cardId }) },
      );
      expect(ownPatch.status).toBe(200);
      const patchedJson = await ownPatch.json();
      expect(patchedJson.card.box).toBe(1);

      const ownDel = await deleteBlunder(
        new NextRequest(`http://localhost:3000/api/account/blunders/${cardId}`, {
          method: 'DELETE',
          headers: { Cookie: `cv_session=${tok1}` },
        }),
        { params: Promise.resolve({ id: cardId }) },
      );
      expect(ownDel.status).toBe(200);
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [u1.id, u2.id] } } });
    }
  });
});
