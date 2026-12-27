export type BlunderQuality = 'mistake' | 'miss' | 'blunder' | 'custom';

export interface BlunderCardItem {
  id: string;
  fingerprint: string;
  fenBefore: string;
  moverColor: 'w' | 'b';
  playedSan: string;
  playedQuality: BlunderQuality;
  bestMoveUci: string;
  bestMoveSan: string;
  cpLoss: number;
  openingName: string;
  sourceLabel: string;
  box: number; // 0..5 Leitner/SM-2 simplified intervals
  nextReviewAt: string; // ISO string
  attempts: number;
  solvedCount: number;
  createdAt: string;
}

const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;

export function createBlunderFingerprint(fenBefore: string, bestMoveUci: string): string {
  // Normalize FEN to board + turn + castling + en-passant (first 4 fields) so move counters don't duplicate
  const keyFen = fenBefore.trim().split(/\s+/).slice(0, 4).join(' ');
  return `${keyFen}|${bestMoveUci.trim().toLowerCase()}`;
}

export function createBlunderCard(input: {
  id?: string;
  fenBefore: string;
  moverColor: 'w' | 'b';
  playedSan?: string;
  playedQuality: BlunderQuality;
  bestMoveUci: string;
  bestMoveSan: string;
  cpLoss?: number;
  openingName?: string;
  sourceLabel?: string;
  nowMs?: number;
}): BlunderCardItem {
  const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();
  const fingerprint = createBlunderFingerprint(input.fenBefore, input.bestMoveUci);
  return {
    id: input.id ?? `bl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fingerprint,
    fenBefore: input.fenBefore.trim(),
    moverColor: input.moverColor,
    playedSan: (input.playedSan ?? '').trim(),
    playedQuality: input.playedQuality,
    bestMoveUci: input.bestMoveUci.trim().toLowerCase(),
    bestMoveSan: input.bestMoveSan.trim(),
    cpLoss: Math.max(0, Math.round(input.cpLoss ?? 0)),
    openingName: (input.openingName ?? 'Cờ tiêu chuẩn').trim(),
    sourceLabel: (input.sourceLabel ?? 'Phân tích ván đấu').trim(),
    box: 0,
    nextReviewAt: nowIso,
    attempts: 0,
    solvedCount: 0,
    createdAt: nowIso,
  };
}

export function applySpacedRepetitionResult(
  card: BlunderCardItem,
  solvedCleanly: boolean,
  nowMs = Date.now(),
): BlunderCardItem {
  const nextBox = solvedCleanly ? Math.min(5, card.box + 1) : Math.max(0, card.box - 1);
  const days = solvedCleanly ? BOX_INTERVAL_DAYS[nextBox] : 0;
  const nextReviewAt = new Date(nowMs + days * 24 * 60 * 60 * 1000).toISOString();
  return {
    ...card,
    box: nextBox,
    nextReviewAt,
    attempts: card.attempts + 1,
    solvedCount: card.solvedCount + (solvedCleanly ? 1 : 0),
  };
}

export function getDueBlunderCards(cards: BlunderCardItem[], nowMs = Date.now()): BlunderCardItem[] {
  return cards
    .filter((c) => new Date(c.nextReviewAt).getTime() <= nowMs)
    .sort((a, b) => {
      if (a.box !== b.box) return a.box - b.box;
      return new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime();
    });
}

export function mergeBlunderCards(
  base: BlunderCardItem[],
  incoming: BlunderCardItem[],
  limit = 100,
): BlunderCardItem[] {
  const byFp = new Map<string, BlunderCardItem>();
  for (const c of base) {
    byFp.set(c.fingerprint, c);
  }
  for (const c of incoming) {
    const existing = byFp.get(c.fingerprint);
    if (!existing) {
      byFp.set(c.fingerprint, c);
    } else if (c.attempts >= existing.attempts) {
      byFp.set(c.fingerprint, {
        ...existing,
        ...c,
        id: existing.id,
        box: Math.max(existing.box, c.box),
        attempts: Math.max(existing.attempts, c.attempts),
        solvedCount: Math.max(existing.solvedCount, c.solvedCount),
      });
    }
  }
  return Array.from(byFp.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
