'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import {
  Brain,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Focus,
  Play,
  RotateCcw,
  Send,
  Timer,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { PiecePalette, type PaletteTool } from '@/components/board/PiecePalette';
import { MoveList, type DisplayMove } from '@/components/board/MoveList';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useZenMode } from '@/hooks/useZenMode';
import { useToast } from '@/components/ui/ToastProvider';
import { BOT_PROFILES } from '@/data/bots';
import { buildFenFromSetup, type EditorBoardMap } from '@/lib/chess/board-editor';
import {
  MEMORY_POSITIONS,
  gradeMemoryReconstruction,
  type MemoryDifficulty,
  type MemoryGradeResult,
} from '@/lib/chess/memory-arena';
import { getGameOutcome } from '@/lib/chess/rules';
import { uciToMoveParts } from '@/lib/chess/notation';
import { playChessSound } from '@/lib/chess/sound';

const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

export function ArenaClient() {
  const { progress, updateBestScores } = useLocalProgress();
  const { getBotMove, stop: stopEngine } = useChessEngine();
  const { zen, toggleZen } = useZenMode();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<'memory' | 'blindfold'>('memory');

  // === Tab 1: Memory Reconstruction ===
  const [difficulty, setDifficulty] = useState<MemoryDifficulty>('easy');
  const [peekSeconds, setPeekSeconds] = useState(5);
  const [posIndex, setPosIndex] = useState(0);
  const [memPhase, setMemPhase] = useState<'idle' | 'memorize' | 'reconstruct' | 'graded'>('idle');
  const [countdown, setCountdown] = useState(5);
  const [placed, setPlaced] = useState<EditorBoardMap>({});
  const [tool, setTool] = useState<PaletteTool>({ kind: 'piece', color: 'w', type: 'k' });
  const [grade, setGrade] = useState<MemoryGradeResult | null>(null);

  const filteredPositions = useMemo(
    () => MEMORY_POSITIONS.filter((p) => p.difficulty === difficulty),
    [difficulty],
  );
  const activeMemPos = filteredPositions[posIndex % filteredPositions.length] ?? MEMORY_POSITIONS[0];

  useEffect(() => {
    if (memPhase !== 'memorize') return;
    if (countdown <= 0) {
      setMemPhase('reconstruct');
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [memPhase, countdown]);

  const startMemoryRound = (nextIdx?: number) => {
    if (typeof nextIdx === 'number') setPosIndex(nextIdx);
    setPlaced({});
    setGrade(null);
    setCountdown(peekSeconds);
    setMemPhase('memorize');
  };

  const handleMemorySquareClick = (sq: Square) => {
    if (memPhase !== 'reconstruct') return;
    setPlaced((prev) => {
      const next = { ...prev };
      if (tool.kind === 'erase') {
        delete next[sq];
        return next;
      }
      const existing = next[sq];
      if (existing && existing.color === tool.color && existing.type === tool.type) {
        delete next[sq];
      } else {
        next[sq] = { color: tool.color, type: tool.type };
      }
      return next;
    });
  };

  const submitMemory = () => {
    const res = gradeMemoryReconstruction(activeMemPos.fen, placed);
    setGrade(res);
    setMemPhase('graded');
    if (res.scorePercent > progress.memoryBest) {
      updateBestScores({ memoryBest: res.scorePercent });
    }
    pushToast(`Độ chính xác trí nhớ: ${res.scorePercent}% (${res.exactMatches}/${res.totalTargetPieces} quân)!`, res.scorePercent >= 80 ? 'success' : 'info');
  };

  const memoryDisplayFen = useMemo(() => {
    if (memPhase === 'memorize' || memPhase === 'idle') return activeMemPos.fen;
    if (memPhase === 'reconstruct' || memPhase === 'graded') {
      return Object.keys(placed).length === 0
        ? EMPTY_FEN
        : buildFenFromSetup(placed, 'w', { K: false, Q: false, k: false, q: false });
    }
    return EMPTY_FEN;
  }, [memPhase, activeMemPos.fen, placed]);

  const memoryHighlights = useMemo(() => {
    if (memPhase !== 'graded' || !grade) return undefined;
    const map: Partial<Record<Square, 'correct' | 'missing' | 'extra'>> = {};
    for (const sq of grade.correctSquares) map[sq] = 'correct';
    for (const sq of grade.missingSquares) map[sq] = 'missing';
    for (const sq of grade.extraSquares) map[sq] = 'extra';
    return map;
  }, [memPhase, grade]);

  // === Tab 2: Blindfold Play (Unrated training) ===
  const [selectedBot, setSelectedBot] = useState(BOT_PROFILES[1]);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [visibilityMode, setVisibilityMode] = useState<'ghost' | 'hidden'>('hidden');
  const [peeking, setPeeking] = useState(false);
  const [peekCount, setPeekCount] = useState(0);
  const [blindGame, setBlindGame] = useState(() => new Chess());
  const [blindFen, setBlindFen] = useState(blindGame.fen());
  const [sanInput, setSanInput] = useState('');
  const [sanError, setSanError] = useState<string | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const [blindStarted, setBlindStarted] = useState(false);

  const blindOutcome = useMemo(() => getGameOutcome(blindGame), [blindFen, blindGame]);
  const blindMoves: DisplayMove[] = useMemo(
    () => blindGame.history().map((san, idx) => ({ san, ply: idx + 1 })),
    [blindFen, blindGame],
  );

  // Trigger bot move in blindfold mode
  useEffect(() => {
    if (tab !== 'blindfold' || !blindStarted || blindOutcome.over) return;
    if (blindGame.turn() === playerColor) return;

    let cancelled = false;
    setBotThinking(true);
    const timer = setTimeout(async () => {
      const move = await getBotMove(blindFen, selectedBot);
      if (cancelled || !move) {
        setBotThinking(false);
        return;
      }
      const parts = uciToMoveParts(move.bestMove);
      if (parts) {
        const clone = new Chess();
        try {
          clone.loadPgn(blindGame.pgn());
        } catch {
          clone.load(blindFen);
        }
        try {
          const moved = clone.move({
            from: parts.from as Square,
            to: parts.to as Square,
            promotion: (parts.promotion as Exclude<PieceSymbol, 'p' | 'k'>) ?? 'q',
          });
          if (moved) {
            setBlindGame(clone);
            setBlindFen(clone.fen());
            playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
            const after = getGameOutcome(clone);
            if (after.over) {
              const won =
                (after.result === '1-0' && playerColor === 'w') ||
                (after.result === '0-1' && playerColor === 'b');
              if (won) updateBestScores({ blindfoldWins: progress.blindfoldWins + 1 });
            }
          }
        } catch {
          // ignore invalid fallback
        }
      }
      setBotThinking(false);
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tab, blindStarted, blindOutcome.over, blindGame, blindFen, playerColor, selectedBot, getBotMove, progress.soundEnabled, progress.blindfoldWins, updateBestScores]);

  const startNewBlindfold = (color: 'w' | 'b' = playerColor) => {
    stopEngine();
    const fresh = new Chess();
    setPlayerColor(color);
    setBlindGame(fresh);
    setBlindFen(fresh.fen());
    setPeekCount(0);
    setPeeking(false);
    setSanError(null);
    setBlindStarted(true);
  };

  const applyBlindMove = (
    from: Square,
    to: Square,
    promotion?: Exclude<PieceSymbol, 'p' | 'k'>,
  ) => {
    if (!blindStarted || blindOutcome.over || blindGame.turn() !== playerColor) return false;
    const clone = new Chess();
    try {
      clone.loadPgn(blindGame.pgn());
    } catch {
      clone.load(blindFen);
    }
    try {
      const moved = clone.move({ from, to, promotion: promotion ?? 'q' });
      if (!moved) return false;
      setBlindGame(clone);
      setBlindFen(clone.fen());
      setSanError(null);
      playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
      const after = getGameOutcome(clone);
      if (after.over) {
        const won =
          (after.result === '1-0' && playerColor === 'w') ||
          (after.result === '0-1' && playerColor === 'b');
        if (won) updateBestScores({ blindfoldWins: progress.blindfoldWins + 1 });
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleSanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = sanInput.trim();
    if (!raw || !blindStarted || blindOutcome.over || blindGame.turn() !== playerColor) return;
    const clone = new Chess();
    try {
      clone.loadPgn(blindGame.pgn());
    } catch {
      clone.load(blindFen);
    }
    try {
      const moved = clone.move(raw);
      if (!moved) {
        setSanError(`Nước đi "${raw}" không hợp lệ trong thế cờ hiện tại.`);
        return;
      }
      setBlindGame(clone);
      setBlindFen(clone.fen());
      setSanInput('');
      setSanError(null);
      playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
    } catch {
      setSanError(`Nước đi "${raw}" không hợp lệ (ví dụ: e4, Nf3, O-O, Qxd5).`);
    }
  };

  const triggerPeek = () => {
    if (peeking) return;
    setPeeking(true);
    setPeekCount((c) => c + 1);
    setTimeout(() => setPeeking(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Đấu Trường Cờ Mù &amp; Trí Nhớ Thế Cờ
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Tính năng độc bản của ChessVerse: luyện trí nhớ bàn cờ 5 giây và đấu Cờ Mù (Blindfold) không làm ảnh hưởng Elo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleZen}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              zen ? 'cv-btn-primary' : 'cv-btn-secondary'
            }`}
          >
            <Focus className="w-4 h-4" />
            <span>Zen (Z)</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('memory')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'memory' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Brain className="w-4 h-4" />
          <span>Luyện Trí Nhớ Thế Cờ (Kỷ lục: {progress.memoryBest}%)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('blindfold')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'blindfold' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <EyeOff className="w-4 h-4" />
          <span>Chơi Cờ Mù (Thắng: {progress.blindfoldWins})</span>
        </button>
      </div>

      {tab === 'memory' ? (
        <div className="grid lg:grid-cols-[minmax(0,540px)_1fr] gap-6 items-start">
          <div className="space-y-3">
            {memPhase === 'memorize' && (
              <div className="cv-panel rounded-xl p-3 border-[var(--cv-gold)]/50 bg-[var(--cv-gold-soft)] text-[var(--cv-gold)] text-sm font-bold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Timer className="w-4 h-4" />
                  Ghi nhớ vị trí các quân cờ!
                </span>
                <span className="font-mono text-lg tabular-nums">{countdown}s</span>
              </div>
            )}

            <ChessBoard
              fen={memoryDisplayFen}
              theme={progress.boardTheme}
              showCoordinates={progress.showCoordinates}
              interactive={false}
              squareHighlights={memoryHighlights}
              onSquareClick={memPhase === 'reconstruct' ? handleMemorySquareClick : undefined}
            />

            {memPhase === 'graded' && grade && (
              <div className="cv-panel rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[var(--cv-ink)] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[var(--cv-emerald)]" />
                    Kết quả: {grade.scorePercent}% chính xác
                  </span>
                  <span className="font-mono text-xs text-[var(--cv-ink-muted)]">
                    Đúng {grade.exactMatches}/{grade.totalTargetPieces} • Thiếu {grade.missingSquares.length} • Sai/Thừa {grade.extraSquares.length}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--cv-ink-muted)] flex flex-wrap gap-3">
                  <span className="text-emerald-400">■ Viền xanh: Đúng</span>
                  <span className="text-amber-400">■ Viền vàng: Bị thiếu</span>
                  <span className="text-red-400">■ Viền đỏ: Sai quân / Thừa</span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="cv-panel rounded-2xl p-4 space-y-3">
              <div className="text-sm font-bold text-[var(--cv-ink)]">{activeMemPos.titleVi}</div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['easy', 'Dễ (5–7 quân)'],
                    ['medium', 'Trung bình (8–11)'],
                    ['hard', 'Cao thủ (12–16)'],
                  ] as const
                ).map(([d, label]) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficulty(d);
                      setPosIndex(0);
                      setMemPhase('idle');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                      difficulty === d ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--cv-ink-muted)]">Thời gian nhìn:</span>
                {[5, 8, 12].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setPeekSeconds(sec)}
                    className={`px-2.5 py-1 rounded-lg font-mono cursor-pointer ${
                      peekSeconds === sec ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {memPhase !== 'reconstruct' ? (
                  <button
                    type="button"
                    onClick={() => startMemoryRound()}
                    className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>{memPhase === 'graded' ? 'Thử lại bài này' : 'Bắt đầu ghi nhớ'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={submitMemory}
                    className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Chấm điểm ngay</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startMemoryRound((posIndex + 1) % filteredPositions.length)}
                  className="cv-btn-secondary px-3.5 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Thế cờ tiếp theo</span>
                </button>
              </div>
            </div>

            {memPhase === 'reconstruct' && (
              <div className="cv-panel rounded-2xl p-4 space-y-2">
                <div className="text-xs font-bold text-[var(--cv-ink)]">
                  Xếp lại thế cờ bạn vừa nhớ (Click ô để đặt quân)
                </div>
                <PiecePalette
                  selected={tool}
                  onSelect={setTool}
                  onClearBoard={() => setPlaced({})}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,540px)_1fr] gap-6 items-start">
          <div className="space-y-3">
            <ChessBoard
              fen={blindFen}
              orientation={playerColor}
              theme={progress.boardTheme}
              showCoordinates
              pieceVisibility={peeking || blindOutcome.over ? 'normal' : visibilityMode}
              interactive={blindStarted && !blindOutcome.over && blindGame.turn() === playerColor}
              onMove={applyBlindMove}
            />

            {/* Keyboard SAN Move Input */}
            <form onSubmit={handleSanSubmit} className="cv-panel rounded-xl p-3 flex gap-2">
              <input
                type="text"
                value={sanInput}
                onChange={(e) => setSanInput(e.target.value)}
                disabled={!blindStarted || blindOutcome.over || botThinking}
                placeholder="Gõ nước đi SAN (vd: e4, Nf3, O-O, Bxc6) rồi Enter..."
                className="cv-panel-subtle flex-1 h-10 px-3 rounded-xl font-mono text-xs text-[var(--cv-ink)]"
              />
              <button
                type="submit"
                disabled={!blindStarted || blindOutcome.over || botThinking}
                className="cv-btn-primary px-4 h-10 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Đi</span>
              </button>
            </form>

            {sanError && (
              <div role="alert" className="rounded-xl p-2.5 text-xs bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]">
                {sanError}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="cv-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--cv-ink)]">Thiết lập Cờ Mù (Unrated)</h2>
                <span className="font-mono text-xs text-[var(--cv-gold)]">
                  Số lần nhìn lén: {peekCount}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  aria-label="Chọn Bot Cờ Mù"
                  value={selectedBot.id}
                  onChange={(e) => {
                    const found = BOT_PROFILES.find((b) => b.id === e.target.value);
                    if (found) setSelectedBot(found);
                  }}
                  className="cv-panel-subtle h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)]"
                >
                  {BOT_PROFILES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.elo} Elo)
                    </option>
                  ))}
                </select>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVisibilityMode('hidden')}
                    className={`flex-1 h-10 rounded-xl text-xs font-medium cursor-pointer ${
                      visibilityMode === 'hidden' ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    Mù hoàn toàn
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibilityMode('ghost')}
                    className={`flex-1 h-10 rounded-xl text-xs font-medium cursor-pointer ${
                      visibilityMode === 'ghost' ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    Mờ 20%
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startNewBlindfold('w')}
                  className="cv-btn-primary px-4 py-2 rounded-xl text-xs font-semibold min-h-[42px] cursor-pointer"
                >
                  {blindStarted ? 'Ván mới (Cầm Trắng)' : 'Bắt đầu (Cầm Trắng)'}
                </button>
                <button
                  type="button"
                  onClick={() => startNewBlindfold('b')}
                  className="cv-btn-secondary px-4 py-2 rounded-xl text-xs font-medium min-h-[42px] cursor-pointer"
                >
                  Cầm Đen
                </button>
                <button
                  type="button"
                  disabled={!blindStarted || peeking}
                  onClick={triggerPeek}
                  className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[42px] inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[var(--cv-gold)]" />
                  <span>{peeking ? 'Đang hiện quân...' : 'Nhìn lén 2s'}</span>
                </button>
              </div>

              {blindOutcome.over && (
                <div className="rounded-xl p-3 bg-[var(--cv-emerald-soft)] text-xs space-y-2">
                  <div className="font-bold text-[var(--cv-emerald)]">
                    Kết thúc ({blindOutcome.result}) — {blindOutcome.reasonVi} • Nhìn lén: {peekCount} lần
                  </div>
                  <Link
                    href={`/analysis?pgn=${encodeURIComponent(blindGame.pgn())}`}
                    className="inline-flex items-center gap-1.5 text-[var(--cv-ink)] font-semibold underline"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Mở phân tích toàn ván vừa đánh</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="cv-panel rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)]">
                  Biên bản nước đi ({blindMoves.length})
                </h3>
                {botThinking && (
                  <span className="text-xs text-[var(--cv-emerald)] font-medium">Bot đang nghĩ...</span>
                )}
              </div>
              <MoveList moves={blindMoves} currentPly={blindMoves.length} maxHeightClass="max-h-[240px]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
