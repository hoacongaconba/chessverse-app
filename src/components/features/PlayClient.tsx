'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  RotateCcw,
  Flag,
  Lightbulb,
  Undo2,
  FlipVertical2,
  Cpu,
  Copy,
  Users,
  Bot,
  Volume2,
  VolumeX,
  Play,
  Focus,
  PenSquare,
} from 'lucide-react';
import { ChessBoard, type BoardArrow, type PremoveSpec } from '@/components/board/ChessBoard';
import { MoveList, type DisplayMove } from '@/components/board/MoveList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useAuth } from '@/hooks/useAuth';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useZenMode } from '@/hooks/useZenMode';
import { BOT_PROFILES } from '@/data/bots';
import { matchOpeningFromSanHistory } from '@/data/openings-tree';
import { computeMaterialBalance, getGameOutcome, safeCreateGame } from '@/lib/chess/rules';
import { playChessSound } from '@/lib/chess/sound';
import { uciToMoveParts } from '@/lib/chess/notation';
import { BOARD_THEMES, type BoardThemeKey } from '@/components/board/board-geometry';

const TIME_CONTROLS = [
  { id: '1+0', label: 'Bullet 1+0', initialSec: 60, incSec: 0 },
  { id: '3+2', label: 'Blitz 3+2', initialSec: 180, incSec: 2 },
  { id: '5+0', label: 'Blitz 5+0', initialSec: 300, incSec: 0 },
  { id: '10+0', label: 'Rapid 10+0', initialSec: 600, incSec: 0 },
  { id: '15+10', label: 'Rapid 15+10', initialSec: 900, incSec: 10 },
  { id: 'unlimited', label: 'Không giới hạn', initialSec: 0, incSec: 0 },
];

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function PlayClient() {
  const searchParams = useSearchParams();
  const { pushToast } = useToast();
  const { user, refresh: refreshAuth } = useAuth();
  const { progress, recordGame, updateBoardPrefs } = useLocalProgress();
  const { getBotMove, stop: stopEngine } = useChessEngine();
  const { setBoardState } = useBoardContext();
  const { zen, toggleZen } = useZenMode();

  const initialBot =
    BOT_PROFILES.find((b) => b.id === searchParams.get('bot')) ?? BOT_PROFILES[2];
  const initialCustomFen = useMemo(() => {
    const qFen = searchParams.get('fen');
    if (!qFen) return null;
    const res = safeCreateGame(qFen);
    return res.ok ? res.game.fen() : null;
  }, [searchParams]);

  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [selectedBot, setSelectedBot] = useState(initialBot);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>(() =>
    initialCustomFen?.split(' ')[1] === 'b' ? 'b' : 'w',
  );
  const [orientation, setOrientation] = useState<'w' | 'b'>(() =>
    initialCustomFen?.split(' ')[1] === 'b' ? 'b' : 'w',
  );
  const [timeControl, setTimeControl] = useState(TIME_CONTROLS[3]); // 10+0
  const [whiteTime, setWhiteTime] = useState(600);
  const [blackTime, setBlackTime] = useState(600);

  const [game, setGame] = useState(() => (initialCustomFen ? new Chess(initialCustomFen) : new Chess()));
  const [fen, setFen] = useState(game.fen());
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hintArrow, setHintArrow] = useState<BoardArrow[]>([]);
  const [queuedPremove, setQueuedPremove] = useState<PremoveSpec | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [manualOutcome, setManualOutcome] = useState<{ result: '1-0' | '0-1' | '1/2-1/2'; reasonVi: string } | null>(null);
  const [confirmResignOpen, setConfirmResignOpen] = useState(false);

  const savedRef = useRef(false);

  const ruleOutcome = useMemo(() => getGameOutcome(game), [fen, game]);
  const finalOutcome = manualOutcome ?? (ruleOutcome.over ? { result: ruleOutcome.result as '1-0' | '0-1' | '1/2-1/2', reasonVi: ruleOutcome.reasonVi } : null);

  const historyVerbose = useMemo(() => game.history({ verbose: true }) as Move[], [fen, game]);
  const displayMoves: DisplayMove[] = useMemo(
    () => historyVerbose.map((m, idx) => ({ san: m.san, ply: idx + 1 })),
    [historyVerbose],
  );
  const opening = useMemo(
    () => matchOpeningFromSanHistory(historyVerbose.map((m) => m.san)),
    [historyVerbose],
  );
  const material = useMemo(() => computeMaterialBalance(fen), [fen]);

  // Share live position with AI Coach
  useEffect(() => {
    setBoardState({
      fen,
      movesSan: historyVerbose.map((m) => m.san),
      pageLabel: mode === 'bot' ? `Đấu với ${selectedBot.name}` : 'Chơi 2 người',
    });
  }, [fen, historyVerbose, mode, selectedBot.name, setBoardState]);

  // Persist completed game once
  useEffect(() => {
    if (!finalOutcome || savedRef.current || historyVerbose.length === 0) return;
    savedRef.current = true;
    playChessSound('end', progress.soundEnabled);

    const outcome: 'win' | 'loss' | 'draw' =
      finalOutcome.result === '1/2-1/2'
        ? 'draw'
        : (finalOutcome.result === '1-0' && playerColor === 'w') ||
            (finalOutcome.result === '0-1' && playerColor === 'b')
          ? 'win'
          : 'loss';

    const baseElo = user?.eloRating ?? progress.eloRating;
    const eloDelta = mode === 'bot' ? (outcome === 'win' ? 14 : outcome === 'loss' ? -10 : 2) : 0;
    const eloAfter = Math.max(400, baseElo + eloDelta);
    const clientRefId = `game-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const payload = {
      clientRefId,
      mode,
      opponentName: mode === 'bot' ? `${selectedBot.name} (${selectedBot.elo})` : 'Người chơi 2',
      opponentElo: mode === 'bot' ? selectedBot.elo : 1200,
      playerColor,
      result: finalOutcome.result,
      outcome,
      timeControl: timeControl.id,
      openingName: opening ? `${opening.nameVi} (${opening.eco})` : 'Cờ tiêu chuẩn',
      movesCount: historyVerbose.length,
      pgn: game.pgn(),
      finalFen: fen,
      eloAfter,
      createdAt: new Date().toISOString(),
    };

    recordGame(payload);
    if (user) {
      void fetch('/api/account/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
        .then((r) => {
          if (r.ok) void refreshAuth();
        })
        .catch(() => {});
    }
  }, [
    finalOutcome,
    historyVerbose.length,
    fen,
    game,
    mode,
    opening,
    playerColor,
    progress.eloRating,
    progress.soundEnabled,
    recordGame,
    selectedBot.elo,
    selectedBot.name,
    timeControl.id,
    user,
    refreshAuth,
  ]);

  // Clock countdown (pure state decrement; timeout outcome handled in dedicated effect)
  useEffect(() => {
    if (!gameStarted || finalOutcome || timeControl.initialSec === 0) return;
    const turn = game.turn();
    const timer = setInterval(() => {
      if (turn === 'w') {
        setWhiteTime((t) => Math.max(0, t - 1));
      } else {
        setBlackTime((t) => Math.max(0, t - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [gameStarted, finalOutcome, timeControl.initialSec, fen, game]);

  useEffect(() => {
    if (!gameStarted || finalOutcome || timeControl.initialSec === 0) return;
    if (whiteTime === 0) {
      setManualOutcome({ result: '0-1', reasonVi: 'Trắng hết giờ — Đen thắng' });
    } else if (blackTime === 0) {
      setManualOutcome({ result: '1-0', reasonVi: 'Đen hết giờ — Trắng thắng' });
    }
  }, [gameStarted, finalOutcome, timeControl.initialSec, whiteTime, blackTime]);

  const playSoundForMove = useCallback(
    (m: Move, nextChess: Chess) => {
      if (nextChess.inCheck()) playChessSound('check', progress.soundEnabled);
      else if (m.promotion) playChessSound('promote', progress.soundEnabled);
      else if (m.flags.includes('k') || m.flags.includes('q')) playChessSound('castle', progress.soundEnabled);
      else if (m.captured) playChessSound('capture', progress.soundEnabled);
      else playChessSound('move', progress.soundEnabled);
    },
    [progress.soundEnabled],
  );

  // Trigger Bot move whenever it is Bot's turn
  useEffect(() => {
    if (mode !== 'bot' || finalOutcome) return;
    if (game.turn() === playerColor) return;

    let cancelled = false;
    setBotThinking(true);

    const timer = setTimeout(async () => {
      try {
        const result = await getBotMove(game.fen(), selectedBot);
        if (cancelled) return;
        const parts = uciToMoveParts(result.bestMove);
        if (!parts) return;

        const next = new Chess();
        if (game.pgn()) next.loadPgn(game.pgn());
        else next.load(game.fen());
        const moved = next.move(parts);
        if (moved) {
          setGame(next);
          setFen(next.fen());
          setLastMove({ from: moved.from, to: moved.to });
          setHintArrow([]);
          playSoundForMove(moved, next);
          if (timeControl.incSec > 0) {
            if (moved.color === 'w') setWhiteTime((t) => t + timeControl.incSec);
            else setBlackTime((t) => t + timeControl.incSec);
          }
        }
      } finally {
        if (!cancelled) setBotThinking(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fen, mode, playerColor, finalOutcome, game, getBotMove, selectedBot, playSoundForMove, timeControl.incSec]);

  const startNewGame = (nextColor = playerColor, nextTc = timeControl, nextMode = mode, nextBot = selectedBot) => {
    stopEngine();
    const fresh = new Chess();
    savedRef.current = false;
    setGame(fresh);
    setFen(fresh.fen());
    setLastMove(null);
    setHintArrow([]);
    setQueuedPremove(null);
    setManualOutcome(null);
    setBotThinking(false);
    setGameStarted(true);
    setPlayerColor(nextColor);
    setOrientation(nextColor);
    setTimeControl(nextTc);
    setWhiteTime(nextTc.initialSec);
    setBlackTime(nextTc.initialSec);
    setMode(nextMode);
    setSelectedBot(nextBot);
  };

  const handlePlayerMove = useCallback(
    (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
      if (finalOutcome || botThinking) return false;
      if (mode === 'bot' && game.turn() !== playerColor) return false;

      const next = new Chess();
      if (game.pgn()) next.loadPgn(game.pgn());
      else next.load(game.fen());
      let moved: Move | null = null;
      try {
        moved = next.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        moved = null;
      }
      if (!moved) {
        playChessSound('illegal', progress.soundEnabled);
        return false;
      }

      setGameStarted(true);
      setGame(next);
      setFen(next.fen());
      setLastMove({ from: moved.from, to: moved.to });
      setHintArrow([]);
      setQueuedPremove(null);
      playSoundForMove(moved, next);

      if (timeControl.incSec > 0) {
        if (moved.color === 'w') setWhiteTime((t) => t + timeControl.incSec);
        else setBlackTime((t) => t + timeControl.incSec);
      }
      return true;
    },
    [finalOutcome, botThinking, mode, game, playerColor, progress.soundEnabled, playSoundForMove, timeControl.incSec],
  );

  // Auto-execute queued premove the instant Bot's turn completes
  useEffect(() => {
    if (!queuedPremove || mode !== 'bot' || finalOutcome || botThinking) return;
    if (game.turn() !== playerColor) return;
    const pm = queuedPremove;
    setQueuedPremove(null);
    handlePlayerMove(pm.from, pm.to, pm.promotion);
  }, [queuedPremove, mode, finalOutcome, botThinking, game, playerColor, handlePlayerMove]);

  const handleUndo = () => {
    if (botThinking || historyVerbose.length === 0) return;
    stopEngine();
    const next = new Chess();
    if (game.pgn()) next.loadPgn(game.pgn());
    next.undo();
    if (mode === 'bot' && next.turn() !== playerColor && next.history().length > 0) {
      next.undo();
    }
    setManualOutcome(null);
    savedRef.current = false;
    setGame(next);
    setFen(next.fen());
    const h = next.history({ verbose: true }) as Move[];
    setLastMove(h.length > 0 ? { from: h[h.length - 1].from, to: h[h.length - 1].to } : null);
    setHintArrow([]);
  };

  const handleHint = async () => {
    if (finalOutcome || botThinking) return;
    pushToast('Đang tính nước đi gợi ý từ Stockfish...', 'info');
    const best = await getBotMove(fen, BOT_PROFILES[5]);
    const parts = uciToMoveParts(best.bestMove);
    if (parts) {
      setHintArrow([{ from: parts.from as Square, to: parts.to as Square, color: 'rgba(16, 185, 129, 0.9)' }]);
      pushToast(`Gợi ý nước mạnh nhất: ${parts.from} → ${parts.to}`, 'success');
    }
  };

  const handleCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(game.pgn() || fen);
      pushToast('Đã sao chép PGN ván cờ vào khay nhớ tạm.', 'success');
    } catch {
      pushToast('Không thể sao chép tự động trên trình duyệt này.', 'error');
    }
  };

  const topPlayerIsBlack = orientation === 'w';
  const topClock = topPlayerIsBlack ? blackTime : whiteTime;
  const bottomClock = topPlayerIsBlack ? whiteTime : blackTime;
  const topLabel =
    mode === 'bot'
      ? topPlayerIsBlack === (playerColor === 'w')
        ? `${selectedBot.name} (${selectedBot.elo})`
        : user?.name || 'Bạn'
      : topPlayerIsBlack
        ? 'Quân Đen'
        : 'Quân Trắng';
  const bottomLabel =
    mode === 'bot'
      ? topPlayerIsBlack === (playerColor === 'w')
        ? user?.name || 'Bạn'
        : `${selectedBot.name} (${selectedBot.elo})`
      : topPlayerIsBlack
        ? 'Quân Trắng'
        : 'Quân Đen';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Chơi Cờ Vua</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            {opening ? `${opening.eco} — ${opening.nameVi}` : 'Đấu với Stockfish 17 WASM hoặc chơi 2 người ngay trên máy.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/editor"
            className="cv-btn-secondary h-11 px-3 rounded-xl text-xs inline-flex items-center gap-1.5"
            title="Tự xếp thế cờ để đấu Bot"
          >
            <PenSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Xếp cờ</span>
          </Link>
          <button
            type="button"
            onClick={toggleZen}
            className={`h-11 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              zen ? 'cv-btn-primary' : 'cv-btn-secondary'
            }`}
            aria-label="Bật/tắt Chế độ Thiền (Zen)"
          >
            <Focus className="w-4 h-4" />
            <span className="hidden sm:inline">Zen</span>
          </button>
          <button
            type="button"
            onClick={() => updateBoardPrefs({ soundEnabled: !progress.soundEnabled })}
            className="cv-btn-secondary w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer"
            aria-label={progress.soundEnabled ? 'Tắt âm thanh cờ' : 'Bật âm thanh cờ'}
          >
            {progress.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <select
            aria-label="Chọn màu bàn cờ"
            value={progress.boardTheme}
            onChange={(e) => updateBoardPrefs({ boardTheme: e.target.value as BoardThemeKey })}
            className="cv-btn-secondary h-11 px-3 rounded-xl text-xs cursor-pointer"
          >
            {(Object.keys(BOARD_THEMES) as BoardThemeKey[]).map((key) => (
              <option key={key} value={key}>
                {BOARD_THEMES[key].nameVi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,560px)_1fr] gap-6 items-start">
        {/* Left: Board + Clocks */}
        <div className="space-y-3">
          {/* Top Player Bar */}
          <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-3 h-3 rounded-full ${topPlayerIsBlack ? 'bg-zinc-800 border border-zinc-500' : 'bg-white border border-zinc-400'}`} />
              <span className="font-semibold text-sm truncate">{topLabel}</span>
              {botThinking && ((mode === 'bot' && playerColor === 'w' && topPlayerIsBlack) || (mode === 'bot' && playerColor === 'b' && !topPlayerIsBlack)) && (
                <span className="text-xs text-[var(--cv-emerald)] animate-pulse">Đang suy nghĩ...</span>
              )}
              {((topPlayerIsBlack && material.diff < 0) || (!topPlayerIsBlack && material.diff > 0)) && (
                <span className="font-mono text-xs text-[var(--cv-gold)]">
                  +{Math.abs(material.diff)}
                </span>
              )}
            </div>
            {timeControl.initialSec > 0 && (
              <div
                className={`font-mono text-base font-bold tabular-nums px-3 py-1 rounded-lg ${
                  topClock <= 30 ? 'bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]' : 'bg-[var(--cv-surface-2)] text-[var(--cv-ink)]'
                }`}
              >
                {formatClock(topClock)}
              </div>
            )}
          </div>

          <ChessBoard
            fen={fen}
            orientation={orientation}
            interactive={!finalOutcome && !botThinking}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={lastMove}
            arrows={hintArrow}
            premoveEnabled={mode === 'bot' && !finalOutcome}
            premoveColor={playerColor}
            queuedPremove={queuedPremove}
            onQueuePremove={setQueuedPremove}
            onMove={handlePlayerMove}
          />

          {/* Bottom Player Bar */}
          <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-3 h-3 rounded-full ${topPlayerIsBlack ? 'bg-white border border-zinc-400' : 'bg-zinc-800 border border-zinc-500'}`} />
              <span className="font-semibold text-sm truncate">{bottomLabel}</span>
              {((topPlayerIsBlack && material.diff > 0) || (!topPlayerIsBlack && material.diff < 0)) && (
                <span className="font-mono text-xs text-[var(--cv-gold)]">
                  +{Math.abs(material.diff)}
                </span>
              )}
            </div>
            {timeControl.initialSec > 0 && (
              <div
                className={`font-mono text-base font-bold tabular-nums px-3 py-1 rounded-lg ${
                  bottomClock <= 30 ? 'bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]' : 'bg-[var(--cv-surface-2)] text-[var(--cv-ink)]'
                }`}
              >
                {formatClock(bottomClock)}
              </div>
            )}
          </div>

          {/* Outcome Banner */}
          {finalOutcome && (
            <div className="cv-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border-[var(--cv-gold)]">
              <div>
                <div className="font-bold text-base text-[var(--cv-gold)]">
                  Kết quả: {finalOutcome.result}
                </div>
                <p className="text-sm text-[var(--cv-ink)]">{finalOutcome.reasonVi}</p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/analysis?pgn=${encodeURIComponent(game.pgn())}`}
                  className="cv-btn-primary px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Phân tích ván này</span>
                </Link>
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="cv-btn-secondary px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 min-h-[44px] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Chơi lại</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Game Setup, Controls & Move List */}
        <div className="space-y-4">
          {/* Mode & Opponent Setup */}
          <div className="cv-panel rounded-2xl p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => startNewGame(playerColor, timeControl, 'bot', selectedBot)}
                className={`min-h-[44px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  mode === 'bot' ? 'cv-btn-primary' : 'cv-btn-secondary'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>Đấu với Máy (AI)</span>
              </button>
              <button
                type="button"
                onClick={() => startNewGame('w', timeControl, 'local', selectedBot)}
                className={`min-h-[44px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  mode === 'local' ? 'cv-btn-primary' : 'cv-btn-secondary'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>2 Người Cùng Máy</span>
              </button>
            </div>

            {mode === 'bot' && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--cv-ink-muted)] block">
                  Chọn đối thủ AI ({selectedBot.elo} Elo — {selectedBot.styleTag})
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
                  {BOT_PROFILES.map((bot) => (
                    <button
                      key={bot.id}
                      type="button"
                      onClick={() => startNewGame(playerColor, timeControl, 'bot', bot)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                        selectedBot.id === bot.id
                          ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)] text-[var(--cv-ink)]'
                          : 'bg-[var(--cv-surface-2)] border-[var(--cv-border)] text-[var(--cv-ink-muted)] hover:text-[var(--cv-ink)]'
                      }`}
                    >
                      <div className="flex justify-between items-center font-semibold">
                        <span>{bot.name}</span>
                        <span className="font-mono text-[var(--cv-gold)] tabular-nums">{bot.elo}</span>
                      </div>
                      <div className="text-[11px] opacity-85 truncate">{bot.title}</div>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-[var(--cv-ink-muted)]">Cầm quân:</span>
                  {(['w', 'b'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => startNewGame(c, timeControl, 'bot', selectedBot)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        playerColor === c ? 'cv-btn-primary' : 'cv-btn-secondary'
                      }`}
                    >
                      {c === 'w' ? 'Trắng (Đi trước)' : 'Đen (Đi sau)'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--cv-ink-muted)] block">Thời gian ván đấu</span>
              <div className="flex flex-wrap gap-1.5">
                {TIME_CONTROLS.map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => startNewGame(playerColor, tc, mode, selectedBot)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                      timeControl.id === tc.id ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startNewGame()}
              className="cv-btn-primary w-full min-h-[44px] rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Bắt đầu ván mới</span>
            </button>
          </div>

          {/* Action Toolbar */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleHint}
                disabled={Boolean(finalOutcome) || botThinking}
                className="cv-btn-secondary min-h-[44px] rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-[var(--cv-gold)]" />
                <span>Gợi ý</span>
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyVerbose.length === 0 || botThinking}
                className="cv-btn-secondary min-h-[44px] rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
                <span>Đi lại</span>
              </button>
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="cv-btn-secondary min-h-[44px] rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FlipVertical2 className="w-4 h-4" />
                <span>Xoay bàn</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResignOpen(true)}
                disabled={Boolean(finalOutcome) || historyVerbose.length === 0}
                className="cv-btn-secondary min-h-[44px] rounded-xl text-xs flex items-center justify-center gap-1.5 text-[var(--cv-danger)] disabled:opacity-45 cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>Đầu hàng</span>
              </button>
            </div>

            <div className="border-t border-[var(--cv-border)] pt-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)]">
                  Biên bản nước đi ({historyVerbose.length})
                </h2>
                <button
                  type="button"
                  onClick={handleCopyPgn}
                  className="text-xs text-[var(--cv-emerald)] inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy PGN</span>
                </button>
              </div>
              <MoveList moves={displayMoves} currentPly={displayMoves.length} />
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResignOpen}
        title="Xác nhận đầu hàng?"
        description="Ván cờ hiện tại sẽ được ghi nhận là thua và lưu vào lịch sử đấu của bạn."
        confirmLabel="Đầu hàng"
        destructive
        onCancel={() => setConfirmResignOpen(false)}
        onConfirm={() => {
          setConfirmResignOpen(false);
          const winner = game.turn() === 'w' ? '0-1' : '1-0';
          setManualOutcome({
            result: winner,
            reasonVi: game.turn() === 'w' ? 'Trắng đầu hàng — Đen thắng' : 'Đen đầu hàng — Trắng thắng',
          });
        }}
      />
    </div>
  );
}
