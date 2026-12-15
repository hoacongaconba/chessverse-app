export interface SwissPlayerState {
  id: string;
  name: string;
  elo: number;
  score: number;
  hadBye: boolean;
  colorsHistory: string; // e.g. "WBW"
}

export interface SwissMatchRecord {
  whitePlayerId: string;
  blackPlayerId: string | null;
  result: string; // "*" | "1-0" | "0-1" | "1/2-1/2"
  isBye: boolean;
}

export interface SwissStanding extends SwissPlayerState {
  rank: number;
  buchholz: number;
  sb: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface SwissPairing {
  boardNumber: number;
  whitePlayerId: string;
  blackPlayerId: string | null;
  isBye: boolean;
}

export function computeSwissStandings(
  players: SwissPlayerState[],
  matches: SwissMatchRecord[],
): SwissStanding[] {
  const stats = new Map<
    string,
    {
      score: number;
      wins: number;
      draws: number;
      losses: number;
      hadBye: boolean;
      colors: string[];
      opponents: Array<{ id: string; pointsScored: number }>;
    }
  >();

  for (const p of players) {
    stats.set(p.id, {
      score: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      hadBye: false,
      colors: [],
      opponents: [],
    });
  }

  for (const m of matches) {
    if (m.isBye) {
      const w = stats.get(m.whitePlayerId);
      if (w) {
        w.score += 1;
        w.wins += 1;
        w.hadBye = true;
      }
      continue;
    }

    if (!m.blackPlayerId) continue;
    const w = stats.get(m.whitePlayerId);
    const b = stats.get(m.blackPlayerId);
    if (!w || !b) continue;

    w.colors.push('W');
    b.colors.push('B');

    if (m.result === '1-0') {
      w.score += 1;
      w.wins += 1;
      b.losses += 1;
      w.opponents.push({ id: m.blackPlayerId, pointsScored: 1 });
      b.opponents.push({ id: m.whitePlayerId, pointsScored: 0 });
    } else if (m.result === '0-1') {
      b.score += 1;
      b.wins += 1;
      w.losses += 1;
      w.opponents.push({ id: m.blackPlayerId, pointsScored: 0 });
      b.opponents.push({ id: m.whitePlayerId, pointsScored: 1 });
    } else if (m.result === '1/2-1/2') {
      w.score += 0.5;
      b.score += 0.5;
      w.draws += 1;
      b.draws += 1;
      w.opponents.push({ id: m.blackPlayerId, pointsScored: 0.5 });
      b.opponents.push({ id: m.whitePlayerId, pointsScored: 0.5 });
    }
  }

  // Compute Buchholz (sum of opponents' scores) & Sonneborn-Berger (weighted by result)
  const list: SwissStanding[] = players.map((p) => {
    const s = stats.get(p.id)!;
    let buchholz = 0;
    let sb = 0;
    for (const opp of s.opponents) {
      const oppScore = stats.get(opp.id)?.score ?? 0;
      buchholz += oppScore;
      sb += oppScore * opp.pointsScored;
    }
    return {
      ...p,
      score: s.score,
      hadBye: s.hadBye,
      colorsHistory: s.colors.join(''),
      buchholz: Math.round(buchholz * 10) / 10,
      sb: Math.round(sb * 100) / 100,
      wins: s.wins,
      draws: s.draws,
      losses: s.losses,
      rank: 0,
    };
  });

  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
    if (b.sb !== a.sb) return b.sb - a.sb;
    if (b.elo !== a.elo) return b.elo - a.elo;
    return a.name.localeCompare(b.name, 'vi');
  });

  return list.map((p, idx) => ({ ...p, rank: idx + 1 }));
}

function chooseColorOrder(a: SwissStanding, b: SwissStanding): [SwissStanding, SwissStanding] {
  const aWhites = (a.colorsHistory.match(/W/g) ?? []).length;
  const aBlacks = (a.colorsHistory.match(/B/g) ?? []).length;
  const bWhites = (b.colorsHistory.match(/W/g) ?? []).length;
  const bBlacks = (b.colorsHistory.match(/B/g) ?? []).length;

  const aBalance = aWhites - aBlacks;
  const bBalance = bWhites - bBlacks;

  if (aBalance !== bBalance) {
    return aBalance < bBalance ? [a, b] : [b, a];
  }
  const aLast = a.colorsHistory.slice(-1);
  const bLast = b.colorsHistory.slice(-1);
  if (aLast === 'B' && bLast !== 'B') return [a, b];
  if (bLast === 'B' && aLast !== 'B') return [b, a];
  return [a, b];
}

export function generateSwissRoundPairings(
  standings: SwissStanding[],
  previousMatches: SwissMatchRecord[],
): SwissPairing[] {
  const playedPairs = new Set<string>();
  for (const m of previousMatches) {
    if (!m.isBye && m.blackPlayerId) {
      playedPairs.add([m.whitePlayerId, m.blackPlayerId].sort().join(':'));
    }
  }

  const pool = [...standings];
  let byePlayer: SwissStanding | null = null;

  // Assign Bye to lowest-ranked player who hasn't received a Bye yet
  if (pool.length % 2 === 1) {
    let byeIdx = -1;
    for (let i = pool.length - 1; i >= 0; i--) {
      if (!pool[i].hadBye) {
        byeIdx = i;
        break;
      }
    }
    if (byeIdx === -1) byeIdx = pool.length - 1;
    byePlayer = pool.splice(byeIdx, 1)[0];
  }

  // Backtracking Swiss matcher minimizing score difference while strictly avoiding rematches
  function backtrack(
    remaining: SwissStanding[],
    allowRematch: boolean,
  ): Array<[SwissStanding, SwissStanding]> | null {
    if (remaining.length === 0) return [];
    const first = remaining[0];
    const rest = remaining.slice(1);

    // Prefer top-half vs bottom-half in Round 1 or closest score neighbor
    const candidates = rest
      .map((opp, idx) => ({ opp, idx }))
      .filter(({ opp }) => {
        if (allowRematch) return true;
        const key = [first.id, opp.id].sort().join(':');
        return !playedPairs.has(key);
      });

    for (const { opp, idx } of candidates) {
      const nextRemaining = rest.filter((_, i) => i !== idx);
      const sub = backtrack(nextRemaining, allowRematch);
      if (sub !== null) {
        return [[first, opp], ...sub];
      }
    }
    return null;
  }

  const pairs = backtrack(pool, false) ?? backtrack(pool, true) ?? [];
  const pairings: SwissPairing[] = pairs.map(([a, b], idx) => {
    const [white, black] = chooseColorOrder(a, b);
    return {
      boardNumber: idx + 1,
      whitePlayerId: white.id,
      blackPlayerId: black.id,
      isBye: false,
    };
  });

  if (byePlayer) {
    pairings.push({
      boardNumber: pairings.length + 1,
      whitePlayerId: byePlayer.id,
      blackPlayerId: null,
      isBye: true,
    });
  }

  return pairings;
}
