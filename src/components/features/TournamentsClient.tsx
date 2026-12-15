'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  Trophy,
  Plus,
  Trash2,
  Swords,
  Sparkles,
  CheckCircle2,
  Zap,
  X,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/hooks/useAuth';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useToast } from '@/components/ui/ToastProvider';
import { BOT_PROFILES } from '@/data/bots';
import { generateChess960Position, randomChess960Id } from '@/lib/chess/chess960';
import { getGameOutcome } from '@/lib/chess/rules';
import { uciToMoveParts } from '@/lib/chess/notation';
import { playChessSound } from '@/lib/chess/sound';
import type { SwissStanding } from '@/lib/chess/swiss';

interface TournamentSummary {
  id: string;
  name: string;
  variant: string;
  timeControl: string;
  totalRounds: number;
  currentRound: number;
  status: string;
  _count: { players: number; matches: number };
}

interface TournamentPlayerRow {
  id: string;
  name: string;
  elo: number;
  isBot: boolean;
  botId: string | null;
}

interface TournamentMatchRow {
  id: string;
  round: number;
  boardNumber: number;
  whitePlayerId: string;
  blackPlayerId: string | null;
  result: string;
  pgn: string;
  isBye: boolean;
}

interface TournamentFull {
  id: string;
  name: string;
  variant: string;
  timeControl: string;
  totalRounds: number;
  currentRound: number;
  status: string;
  players: TournamentPlayerRow[];
  matches: TournamentMatchRow[];
}

interface DraftPlayer {
  name: string;
  elo: number;
  isBot: boolean;
  botId?: string;
}

function buildQuickRoster(userName: string): DraftPlayer[] {
  return [
    { name: userName || 'Bạn', elo: 1350, isBot: false },
    ...BOT_PROFILES.slice(0, 7).map((b) => ({
      name: b.name,
      elo: b.elo,
      isBot: true,
      botId: b.id,
    })),
  ];
}

function simulateEloResult(whiteElo: number, blackElo: number): '1-0' | '0-1' | '1/2-1/2' {
  const expectedWhite = 1 / (1 + Math.pow(10, (blackElo - whiteElo) / 400));
  const roll = Math.random();
  const drawBand = 0.16;
  if (roll < Math.max(0.05, expectedWhite - drawBand / 2)) return '1-0';
  if (roll < Math.min(0.95, expectedWhite + drawBand / 2)) return '1/2-1/2';
  return '0-1';
}

export function TournamentsClient() {
  const { user } = useAuth();
  const { progress } = useLocalProgress();
  const { getBotMove, stop } = useChessEngine();
  const { pushToast } = useToast();

  const [list, setList] = useState<TournamentSummary[]>([]);
  const [active, setActive] = useState<TournamentFull | null>(null);
  const [standings, setStandings] = useState<SwissStanding[]>([]);

  // Create form state
  const [tName, setTName] = useState('Giải Swiss ChessVerse Mở Rộng');
  const [tVariant, setTVariant] = useState<'standard' | 'chess960'>('standard');
  const [tRounds, setTRounds] = useState(3);
  const [draftPlayers, setDraftPlayers] = useState<DraftPlayer[]>(() => buildQuickRoster('Bạn'));
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerElo, setNewPlayerElo] = useState('1400');
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Live inline match board state
  const [liveMatch, setLiveMatch] = useState<{
    match: TournamentMatchRow;
    white: TournamentPlayerRow;
    black: TournamentPlayerRow;
    startFen: string;
    fen: string;
    movesSan: string[];
    humanColor: 'w' | 'b' | 'both';
    botProfile: (typeof BOT_PROFILES)[number] | null;
  } | null>(null);
  const [liveBotThinking, setLiveBotThinking] = useState(false);

  const loadList = useCallback(async () => {
    const res = await fetch('/api/tournaments', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { tournaments: TournamentSummary[] };
      setList(data.tournaments ?? []);
    }
  }, []);

  const loadTournament = useCallback(async (id: string) => {
    const res = await fetch(`/api/tournaments/${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { tournament: TournamentFull; standings: SwissStanding[] };
      setActive(data.tournament);
      setStandings(data.standings);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (user?.name) {
      setDraftPlayers((prev) =>
        prev.length > 0 && prev[0].name === 'Bạn'
          ? [{ ...prev[0], name: user.name }, ...prev.slice(1)]
          : prev,
      );
    }
  }, [user?.name]);

  const playerMap = useMemo(() => {
    const map = new Map<string, TournamentPlayerRow>();
    for (const p of active?.players ?? []) map.set(p.id, p);
    return map;
  }, [active]);

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftPlayers.length < 4) {
      pushToast('Giải đấu Swiss cần tối thiểu 4 kỳ thủ.', 'error');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/tournaments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tName.trim() || 'Giải Swiss ChessVerse',
          variant: tVariant,
          totalRounds: tRounds,
          timeControl: '10+0',
          players: draftPlayers,
        }),
      });
      const data = (await res.json()) as {
        tournament?: TournamentFull;
        standings?: SwissStanding[];
        error?: string;
      };
      if (!res.ok || !data.tournament) {
        pushToast(data.error || 'Không thể tạo giải đấu.', 'error');
        return;
      }
      setActive(data.tournament);
      setStandings(data.standings ?? []);
      await loadList();
      pushToast(`Đã khởi tạo giải "${data.tournament.name}" và chia cặp Vòng 1!`, 'success');
    } finally {
      setCreating(false);
    }
  };

  const submitMatchResult = useCallback(
    async (matchId: string, result: '1-0' | '0-1' | '1/2-1/2', pgn?: string) => {
      if (!active) return;
      const res = await fetch(`/api/tournaments/${encodeURIComponent(active.id)}/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, result, pgn }),
      });
      if (res.ok) {
        const data = (await res.json()) as { tournament: TournamentFull; standings: SwissStanding[] };
        setActive(data.tournament);
        setStandings(data.standings);
        void loadList();
      }
    },
    [active, loadList],
  );

  const simulateBotMatchesInCurrentRound = async () => {
    if (!active) return;
    const pendingBotMatches = active.matches.filter((m) => {
      if (m.round !== active.currentRound || m.result !== '*' || m.isBye || !m.blackPlayerId) return false;
      const w = playerMap.get(m.whitePlayerId);
      const b = playerMap.get(m.blackPlayerId);
      return Boolean(w?.isBot && b?.isBot);
    });
    if (pendingBotMatches.length === 0) {
      pushToast('Không còn trận Bot vs Bot nào chưa có kết quả trong vòng hiện tại.', 'info');
      return;
    }
    for (const m of pendingBotMatches) {
      const w = playerMap.get(m.whitePlayerId)!;
      const b = playerMap.get(m.blackPlayerId!)!;
      await submitMatchResult(m.id, simulateEloResult(w.elo, b.elo));
    }
    pushToast(`Đã mô phỏng xong ${pendingBotMatches.length} ván đấu Bot theo chuẩn Elo!`, 'success');
  };

  const openLiveBoardForMatch = (m: TournamentMatchRow) => {
    if (!active || !m.blackPlayerId) return;
    const white = playerMap.get(m.whitePlayerId);
    const black = playerMap.get(m.blackPlayerId);
    if (!white || !black) return;

    const startFen =
      active.variant === 'chess960'
        ? generateChess960Position(randomChess960Id()).fen
        : new Chess().fen();

    let humanColor: 'w' | 'b' | 'both' = 'both';
    let botProfile: (typeof BOT_PROFILES)[number] | null = null;

    if (!white.isBot && black.isBot) {
      humanColor = 'w';
      botProfile = BOT_PROFILES.find((b) => b.id === black.botId) ?? BOT_PROFILES[2];
    } else if (white.isBot && !black.isBot) {
      humanColor = 'b';
      botProfile = BOT_PROFILES.find((b) => b.id === white.botId) ?? BOT_PROFILES[2];
    }

    setLiveMatch({
      match: m,
      white,
      black,
      startFen,
      fen: startFen,
      movesSan: [],
      humanColor,
      botProfile,
    });
  };

  // Live tournament match bot turn
  useEffect(() => {
    if (!liveMatch || !liveMatch.botProfile || liveMatch.humanColor === 'both') return;
    const chess = new Chess(liveMatch.fen);
    const outcome = getGameOutcome(chess);
    if (outcome.over) return;
    if (chess.turn() === liveMatch.humanColor) return;

    let cancelled = false;
    setLiveBotThinking(true);
    const timer = setTimeout(async () => {
      try {
        const evalRes = await getBotMove(liveMatch.fen, liveMatch.botProfile!);
        if (cancelled) return;
        const parts = uciToMoveParts(evalRes.bestMove);
        if (!parts) return;
        const next = new Chess(liveMatch.startFen);
        for (const san of liveMatch.movesSan) next.move(san);
        const moved = next.move(parts);
        if (!moved) return;
        playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
        const nextMoves = [...liveMatch.movesSan, moved.san];
        const nextFen = next.fen();
        setLiveMatch((prev) => (prev ? { ...prev, fen: nextFen, movesSan: nextMoves } : null));

        const after = getGameOutcome(next);
        if (after.over && after.result !== '*') {
          await submitMatchResult(liveMatch.match.id, after.result, next.pgn());
          pushToast(`Ván giải đấu kết thúc (${after.result}) — Đã cập nhật BXH Swiss!`, 'success');
          setLiveMatch(null);
        }
      } finally {
        if (!cancelled) setLiveBotThinking(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [liveMatch, getBotMove, progress.soundEnabled, submitMatchResult, pushToast]);

  const handleLiveBoardMove = async (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    if (!liveMatch || liveBotThinking) return false;
    const next = new Chess(liveMatch.startFen);
    for (const san of liveMatch.movesSan) next.move(san);
    if (liveMatch.humanColor !== 'both' && next.turn() !== liveMatch.humanColor) return false;

    let moved: Move | null = null;
    try {
      moved = next.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      moved = null;
    }
    if (!moved) return false;

    playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
    const nextMoves = [...liveMatch.movesSan, moved.san];
    const nextFen = next.fen();
    setLiveMatch((prev) => (prev ? { ...prev, fen: nextFen, movesSan: nextMoves } : null));

    const after = getGameOutcome(next);
    if (after.over && after.result !== '*') {
      await submitMatchResult(liveMatch.match.id, after.result, next.pgn());
      pushToast(`Ván giải đấu kết thúc (${after.result}) — Đã cập nhật BXH Swiss!`, 'success');
      setLiveMatch(null);
    }
    return true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
          Quản Lý &amp; Thi Đấu Giải Swiss
        </h1>
        <p className="text-sm text-[var(--cv-ink-muted)]">
          Tổ chức giải đấu hệ Thụy Sĩ chuẩn FIDE (tránh tái đấu, cân bằng màu, tính hệ số Buchholz &amp; Sonneborn-Berger) và đấu trực tiếp từng vòng trên bàn cờ.
        </p>
      </div>

      {/* Inline Live Tournament Game Modal */}
      {liveMatch && (
        <div className="cv-panel rounded-2xl p-5 border-[var(--cv-emerald)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-[var(--cv-ink)]">
                Bàn {liveMatch.match.boardNumber} — Vòng {liveMatch.match.round}: {liveMatch.white.name} vs {liveMatch.black.name}
              </h2>
              <p className="text-xs text-[var(--cv-ink-muted)]">
                {liveBotThinking ? 'Đối thủ AI đang suy nghĩ...' : 'Chơi hết ván để hệ thống tự lưu PGN và cập nhật bảng xếp hạng Swiss.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await submitMatchResult(liveMatch.match.id, '1/2-1/2');
                  stop();
                  setLiveMatch(null);
                  pushToast('Đã ghi nhận kết quả hòa 1/2-1/2.', 'info');
                }}
                className="cv-btn-secondary px-3 py-2 rounded-lg text-xs cursor-pointer"
              >
                Ghi nhận Hòa
              </button>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setLiveMatch(null);
                }}
                className="cv-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                aria-label="Đóng bàn đấu giải"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="max-w-[460px] mx-auto">
            <ChessBoard
              fen={liveMatch.fen}
              orientation={liveMatch.humanColor === 'b' ? 'b' : 'w'}
              interactive={!liveBotThinking}
              theme={progress.boardTheme}
              showCoordinates={progress.showCoordinates}
              onMove={(f, t, p) => {
                void handleLiveBoardMove(f, t, p);
              }}
            />
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Left: Create Tournament + Saved List */}
        <div className="space-y-4">
          <form onSubmit={handleCreateTournament} className="cv-panel rounded-2xl p-4 space-y-3.5">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Plus className="w-4 h-4 text-[var(--cv-emerald)]" />
              <span>Tạo Giải Đấu Swiss Mới</span>
            </h2>

            <input
              type="text"
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              placeholder="Tên giải đấu..."
              className="cv-panel-subtle w-full h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Thể thức giải"
                value={tVariant}
                onChange={(e) => setTVariant(e.target.value as 'standard' | 'chess960')}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="standard">Cờ Tiêu chuẩn</option>
                <option value="chess960">Cờ 960</option>
              </select>
              <select
                aria-label="Số vòng đấu"
                value={tRounds}
                onChange={(e) => setTRounds(Number(e.target.value))}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                {[2, 3, 4, 5, 7].map((r) => (
                  <option key={r} value={r}>
                    {r} vòng Swiss
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--cv-ink-muted)]">Danh sách kỳ thủ ({draftPlayers.length})</span>
                <button
                  type="button"
                  onClick={() => setDraftPlayers(buildQuickRoster(user?.name || 'Bạn'))}
                  className="text-[var(--cv-emerald)] hover:underline cursor-pointer"
                >
                  Điền nhanh 8 kỳ thủ
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Thêm tên kỳ thủ..."
                  className="cv-panel-subtle flex-1 h-9 px-2.5 rounded-lg text-xs text-[var(--cv-ink)]"
                />
                <input
                  type="number"
                  value={newPlayerElo}
                  onChange={(e) => setNewPlayerElo(e.target.value)}
                  aria-label="Elo kỳ thủ"
                  className="cv-panel-subtle w-20 h-9 px-2 rounded-lg font-mono text-xs text-[var(--cv-ink)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newPlayerName.trim();
                    if (!clean) return;
                    setDraftPlayers((prev) => [
                      ...prev,
                      { name: clean, elo: Number(newPlayerElo) || 1200, isBot: false },
                    ]);
                    setNewPlayerName('');
                  }}
                  className="cv-btn-secondary px-3 h-9 rounded-lg text-xs cursor-pointer"
                >
                  Thêm
                </button>
              </div>

              <div className="max-h-[160px] overflow-y-auto space-y-1 pr-1">
                {draftPlayers.map((p, idx) => (
                  <div
                    key={`${p.name}-${idx}`}
                    className="cv-panel-subtle px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      {p.name} {p.isBot && <span className="text-[10px] text-[var(--cv-emerald)]">(AI)</span>}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[var(--cv-gold)] tabular-nums">{p.elo}</span>
                      <button
                        type="button"
                        onClick={() => setDraftPlayers((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Xóa ${p.name}`}
                        className="text-[var(--cv-ink-muted)] hover:text-[var(--cv-danger)] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="cv-btn-primary w-full min-h-[44px] rounded-xl text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>{creating ? 'Đang chia cặp vòng 1...' : 'Khởi tạo Giải Đấu Swiss'}</span>
            </button>
          </form>

          {/* Existing Tournaments */}
          <div className="cv-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="font-bold text-sm">Giải đấu gần đây ({list.length})</h2>
            {list.length === 0 ? (
              <p className="text-xs text-[var(--cv-ink-muted)]">Chưa có giải đấu nào.</p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {list.map((t) => (
                  <div
                    key={t.id}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      active?.id === t.id
                        ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)]'
                        : 'bg-[var(--cv-surface-2)]/70 border-[var(--cv-border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void loadTournament(t.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="font-semibold text-[var(--cv-ink)] truncate">{t.name}</div>
                      <div className="text-[11px] text-[var(--cv-ink-muted)]">
                        Vòng {t.currentRound}/{t.totalRounds} • {t._count.players} kỳ thủ •{' '}
                        {t.status === 'finished' ? 'Đã kết thúc' : 'Đang diễn ra'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(t.id)}
                      aria-label={`Xóa giải ${t.name}`}
                      className="p-1.5 text-[var(--cv-ink-muted)] hover:text-[var(--cv-danger)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Tournament Standings + Pairings */}
        <div className="space-y-5">
          {!active ? (
            <div className="cv-panel rounded-2xl p-10 text-center space-y-3">
              <Trophy className="w-10 h-10 text-[var(--cv-gold)] mx-auto" />
              <h2 className="text-lg font-bold">Chưa chọn giải đấu</h2>
              <p className="text-sm text-[var(--cv-ink-muted)] max-w-md mx-auto">
                Tạo ngay một giải đấu Swiss ở cột bên trái (mặc định sẵn 8 kỳ thủ gồm Bạn + 7 Bot Stockfish) để hệ thống tự động chia cặp và xếp hạng Buchholz!
              </p>
            </div>
          ) : (
            <>
              <div className="cv-panel rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-[var(--cv-ink)] flex items-center gap-2">
                      <span>{active.name}</span>
                      {active.status === 'finished' && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--cv-gold-soft)] text-[var(--cv-gold)] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn thành
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-[var(--cv-ink-muted)]">
                      Vòng {active.currentRound} / {active.totalRounds} • {active.variant === 'chess960' ? 'Cờ 960' : 'Cờ Tiêu chuẩn'}
                    </p>
                  </div>
                  {active.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => void simulateBotMatchesInCurrentRound()}
                      className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[40px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-[var(--cv-gold)]" />
                      <span>Tự đấu các bàn Bot</span>
                    </button>
                  )}
                </div>

                {/* Swiss Standings Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-[var(--cv-border)] text-[var(--cv-ink-muted)]">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-2">Kỳ thủ</th>
                        <th className="py-2 pr-2 text-right font-mono">Elo</th>
                        <th className="py-2 pr-2 text-right font-mono">Điểm</th>
                        <th className="py-2 pr-2 text-right font-mono">Buchholz</th>
                        <th className="py-2 pr-2 text-right font-mono">SB</th>
                        <th className="py-2 text-right font-mono">W/D/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cv-border)]">
                      {standings.map((s) => (
                        <tr key={s.id} className="hover:bg-[var(--cv-surface-2)]/50">
                          <td className="py-2 pr-2 font-mono font-bold text-[var(--cv-gold)]">{s.rank}</td>
                          <td className="py-2 pr-2 font-semibold text-[var(--cv-ink)]">{s.name}</td>
                          <td className="py-2 pr-2 text-right font-mono tabular-nums text-[var(--cv-ink-muted)]">
                            {s.elo}
                          </td>
                          <td className="py-2 pr-2 text-right font-mono font-bold tabular-nums text-[var(--cv-emerald)]">
                            {s.score}
                          </td>
                          <td className="py-2 pr-2 text-right font-mono tabular-nums">{s.buchholz}</td>
                          <td className="py-2 pr-2 text-right font-mono tabular-nums">{s.sb}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-[var(--cv-ink-muted)]">
                            {s.wins}/{s.draws}/{s.losses}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Rounds & Pairings */}
              <div className="space-y-4">
                {Array.from({ length: active.currentRound }, (_, idx) => active.currentRound - idx).map(
                  (roundNum) => {
                    const roundMatches = active.matches.filter((m) => m.round === roundNum);
                    return (
                      <div key={roundNum} className="cv-panel rounded-2xl p-4 space-y-2.5">
                        <h3 className="font-bold text-sm text-[var(--cv-ink)] flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[var(--cv-emerald)]" />
                          <span>Lịch thi đấu Vòng {roundNum}</span>
                        </h3>
                        <div className="space-y-2">
                          {roundMatches.map((m) => {
                            const w = playerMap.get(m.whitePlayerId);
                            const b = m.blackPlayerId ? playerMap.get(m.blackPlayerId) : null;
                            return (
                              <div
                                key={m.id}
                                className="cv-panel-subtle rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-[var(--cv-ink-muted)]">B{m.boardNumber}</span>
                                  <span className="font-semibold text-[var(--cv-ink)]">
                                    {w?.name ?? 'Trắng'}
                                  </span>
                                  <span className="text-[var(--cv-ink-muted)]">vs</span>
                                  <span className="font-semibold text-[var(--cv-ink)]">
                                    {m.isBye ? 'MIỄN ĐẤU (BYE +1)' : b?.name ?? 'Đen'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {m.result === '*' && !m.isBye ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openLiveBoardForMatch(m)}
                                        className="cv-btn-primary px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Swords className="w-3.5 h-3.5" />
                                        <span>Đấu ngay</span>
                                      </button>
                                      {(['1-0', '1/2-1/2', '0-1'] as const).map((r) => (
                                        <button
                                          key={r}
                                          type="button"
                                          onClick={() => void submitMatchResult(m.id, r)}
                                          className="cv-btn-secondary px-2 py-1.5 rounded-lg font-mono text-[11px] cursor-pointer"
                                        >
                                          {r === '1/2-1/2' ? '½-½' : r}
                                        </button>
                                      ))}
                                    </>
                                  ) : (
                                    <span className="font-mono font-bold px-2.5 py-1 rounded-lg bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)]">
                                      {m.result}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Xóa giải đấu Swiss này?"
        description="Toàn bộ bảng xếp hạng và biên bản các vòng đấu của giải này sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa giải đấu"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          await fetch(`/api/tournaments/${encodeURIComponent(deleteId)}`, { method: 'DELETE' });
          if (active?.id === deleteId) {
            setActive(null);
            setStandings([]);
          }
          setDeleteId(null);
          await loadList();
          pushToast('Đã xóa giải đấu.', 'info');
        }}
      />
    </div>
  );
}
