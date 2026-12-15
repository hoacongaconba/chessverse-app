export interface Chess960Position {
  id: number; // 0..959 (518 = standard starting position)
  backRank: string; // e.g. "RNBQKBNR"
  fen: string;
  standardCastling: boolean;
}

// Lookup table for placing 2 Knights among 5 remaining empty squares (C(5,2) = 10)
const KNIGHT_POSITIONS: ReadonlyArray<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
];

/**
 * Generates exact FIDE Scharnagl Chess960 back rank for index 0..959.
 * Index 518 equals standard chess "RNBQKBNR".
 */
export function generateChess960BackRank(rawId: number): string {
  const id = ((Math.floor(rawId) % 960) + 960) % 960;
  const rank: Array<string | null> = Array(8).fill(null);

  // 1. Light-squared bishop (files b=1, d=3, f=5, h=7)
  const b1 = id % 4;
  rank[b1 * 2 + 1] = 'B';
  let n = Math.floor(id / 4);

  // 2. Dark-squared bishop (files a=0, c=2, e=4, g=6)
  const b2 = n % 4;
  rank[b2 * 2] = 'B';
  n = Math.floor(n / 4);

  // 3. Queen on one of 6 remaining empty squares
  const q = n % 6;
  const emptyAfterBishops = rank
    .map((v, idx) => (v === null ? idx : -1))
    .filter((idx) => idx !== -1);
  rank[emptyAfterBishops[q]] = 'Q';
  n = Math.floor(n / 6);

  // 4. Two knights on 2 of 5 remaining empty squares
  const [kn1, kn2] = KNIGHT_POSITIONS[n % 10];
  const emptyAfterQueen = rank
    .map((v, idx) => (v === null ? idx : -1))
    .filter((idx) => idx !== -1);
  rank[emptyAfterQueen[kn1]] = 'N';
  rank[emptyAfterQueen[kn2]] = 'N';

  // 5. Remaining 3 squares MUST be R - K - R in order (King strictly between Rooks)
  const remaining = rank
    .map((v, idx) => (v === null ? idx : -1))
    .filter((idx) => idx !== -1);
  rank[remaining[0]] = 'R';
  rank[remaining[1]] = 'K';
  rank[remaining[2]] = 'R';

  return rank.join('');
}

export function isValidChess960BackRank(rank: string): boolean {
  if (rank.length !== 8) return false;
  const counts: Record<string, number> = {};
  for (const ch of rank) counts[ch] = (counts[ch] ?? 0) + 1;
  if (counts.K !== 1 || counts.Q !== 1 || counts.R !== 2 || counts.B !== 2 || counts.N !== 2) {
    return false;
  }
  const b1 = rank.indexOf('B');
  const b2 = rank.lastIndexOf('B');
  if (b1 % 2 === b2 % 2) return false; // Bishops must be on opposite square colors

  const r1 = rank.indexOf('R');
  const k = rank.indexOf('K');
  const r2 = rank.lastIndexOf('R');
  return r1 < k && k < r2; // King must sit strictly between the two Rooks
}

export function generateChess960Position(rawId: number): Chess960Position {
  const id = ((Math.floor(rawId) % 960) + 960) % 960;
  const backRank = generateChess960BackRank(id);
  const lower = backRank.toLowerCase();
  const standardCastling = backRank[0] === 'R' && backRank[4] === 'K' && backRank[7] === 'R';
  const castling = standardCastling ? 'KQkq' : '-';
  const fen = `${lower}/pppppppp/8/8/8/8/PPPPPPPP/${backRank} w ${castling} - 0 1`;

  return { id, backRank, fen, standardCastling };
}

export function randomChess960Id(): number {
  return Math.floor(Math.random() * 960);
}
