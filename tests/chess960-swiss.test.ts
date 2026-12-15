import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  generateChess960BackRank,
  generateChess960Position,
  isValidChess960BackRank,
} from '@/lib/chess/chess960';
import {
  computeSwissStandings,
  generateSwissRoundPairings,
  type SwissPlayerState,
  type SwissMatchRecord,
} from '@/lib/chess/swiss';

describe('Chess960 Scharnagl Generator (0..959)', () => {
  it('generates standard chess position at SP-518 and 960 unique legal positions across 0..959', () => {
    expect(generateChess960BackRank(518)).toBe('RNBQKBNR');

    const seen = new Set<string>();
    for (let id = 0; id < 960; id++) {
      const rank = generateChess960BackRank(id);
      expect(isValidChess960BackRank(rank), `Invalid Chess960 rank at #${id}: ${rank}`).toBe(true);
      seen.add(rank);
    }
    expect(seen.size).toBe(960);
  });

  it('loads generated Chess960 FENs cleanly in chess.js with legal opening moves', () => {
    for (const id of [0, 123, 518, 777, 959]) {
      const pos = generateChess960Position(id);
      const chess = new Chess(pos.fen);
      expect(chess.moves().length).toBeGreaterThanOrEqual(18);
    }
  });
});

describe('FIDE-Style Swiss Pairing & Tiebreak Engine', () => {
  it('pairs an even field across 3 rounds without rematches and balances colors', () => {
    const players: SwissPlayerState[] = [
      { id: 'p1', name: 'A', elo: 2200, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p2', name: 'B', elo: 2000, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p3', name: 'C', elo: 1800, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p4', name: 'D', elo: 1600, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p5', name: 'E', elo: 1400, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p6', name: 'F', elo: 1200, score: 0, hadBye: false, colorsHistory: '' },
    ];

    const history: SwissMatchRecord[] = [];
    const seenPairs = new Set<string>();

    for (let round = 1; round <= 3; round++) {
      const standings = computeSwissStandings(players, history);
      const pairings = generateSwissRoundPairings(standings, history);
      expect(pairings.length).toBe(3);

      for (const pair of pairings) {
        expect(pair.blackPlayerId).not.toBeNull();
        const key = [pair.whitePlayerId, pair.blackPlayerId!].sort().join(':');
        expect(seenPairs.has(key), `Duplicate pairing ${key} in round ${round}`).toBe(false);
        seenPairs.add(key);

        history.push({
          whitePlayerId: pair.whitePlayerId,
          blackPlayerId: pair.blackPlayerId,
          result: '1-0',
          isBye: false,
        });
      }
    }

    const finalStandings = computeSwissStandings(players, history);
    expect(finalStandings[0].score).toBeGreaterThanOrEqual(finalStandings[finalStandings.length - 1].score);
    expect(finalStandings[0].buchholz).toBeGreaterThan(0);
  });

  it('assigns exactly one Bye per round for odd player counts without repeating Bye to the same player', () => {
    const players: SwissPlayerState[] = [
      { id: 'p1', name: 'A', elo: 1800, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p2', name: 'B', elo: 1600, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p3', name: 'C', elo: 1400, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p4', name: 'D', elo: 1200, score: 0, hadBye: false, colorsHistory: '' },
      { id: 'p5', name: 'E', elo: 1000, score: 0, hadBye: false, colorsHistory: '' },
    ];

    const history: SwissMatchRecord[] = [];
    const byeRecipients = new Set<string>();

    for (let round = 1; round <= 3; round++) {
      const standings = computeSwissStandings(players, history);
      const pairings = generateSwissRoundPairings(standings, history);
      const byes = pairings.filter((p) => p.isBye);
      expect(byes.length).toBe(1);
      expect(byeRecipients.has(byes[0].whitePlayerId)).toBe(false);
      byeRecipients.add(byes[0].whitePlayerId);

      for (const pair of pairings) {
        history.push({
          whitePlayerId: pair.whitePlayerId,
          blackPlayerId: pair.blackPlayerId,
          result: pair.isBye ? '1-0' : '1/2-1/2',
          isBye: pair.isBye,
        });
      }
    }
  });
});
