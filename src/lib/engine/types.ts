export interface EngineEval {
  depth: number;
  scoreCp: number; // Always normalized to White's perspective (+ = White ahead)
  mate: number | null; // Positive = White mates in N, Negative = Black mates in N
  bestMove: string; // UCI e.g. "e2e4", "e7e8q"
  pv: string[];
  multipv: number;
  source?: 'stockfish' | 'fallback';
}

export interface BotProfile {
  id: string;
  name: string;
  title: string;
  elo: number;
  skillLevel: number; // 0..20
  depth: number;
  moveTimeMs: number;
  styleTag: string;
  description: string;
  accentColor: string;
}
