'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { Shuffle, Cpu, Users, RotateCcw, FlipVertical2, Bot } from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { MoveList } from '@/components/board/MoveList';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useAuth } from '@/hooks/useAuth';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useToast } from '@/components/ui/ToastProvider';
import { BOT_PROFILES } from '@/data/bots';
import { generateChess960Position, randomChess960Id } from '@/lib/chess/chess960';
import { getGameOutcome } from '@/lib/chess/rules';
import { uciToMoveParts } from '@/lib/chess/notation';
import { playChessSound } from '@/lib/chess/sound';

const PRESET_IDS = [
  { id: 518, label: '#518 (Chuẩn)' },
  { id: 0, label: '#0 (BBQNNRKR)' },
  { id: 356, label: '#356' },
  { id: 777, label: '#777' },
  { id: 959, label: '#959' },
];

export function Chess960Client() {
  const router = useRouter();
  const { user } = useAuth();
  const { progress } = useLocalProgress();
  const { getBotMove, stop } = useChessEngine();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();

  const [posId, setPosId] = useState(356);
  const [idInput, setIdInput] = useState('356');
  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [selectedBot, setSelectedBot] = useState(BOT_PROFILES[2]);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [botThinking, setBotThinking] = useState(false);

  const initialPosition = useMemo(() => generateChess960Position(posId), [posId]);
  const [game, setGame] = useState(() => new Chess(initialPosition.fen));
  const [fen, setFen] = useState(initialPosition.fen);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  const loadPositionId = (nextId: number) => {
    stop();
    const clamped = ((Math.floor(nextId) % 960) + 960) % 960;
    const pos = generateChess960Position(clamped);
    setPosId(clamped);
    setIdInput(String(clamped));
    const fresh = new Chess(pos.fen);
    setGame(fresh);
    setFen(fresh.fen());
    setLastMove(null);
    setBotThinking(false);
  };

  const historyVerbose = useMemo(() => game.history({ verbose: true }) as Move[], [fen, game]);
  const outcome = useMemo(() => getGameOutcome(game), [fen, game]);

  useEffect(() => {
    setBoardState({
      fen,
      movesSan: historyVerbose.map((m) => m.san),
      pageLabel: `Cờ 960 #${posId} (${initialPosition.backRank})`,
    });
  }, [fen, historyVerbose, posId, initialPosition.backRank, setBoardState]);

  // Bot reply as Black
  useEffect(() => {
    if (mode !== 'bot' || outcome.over || game.turn() !== 'b') return;
    let cancelled = false;
    setBotThinking(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getBotMove(game.fen(), selectedBot);
        if (cancelled) return;
        const parts = uciToMoveParts(res.bestMove);
        if (!parts) return;
        const next = new Chess(initialPosition.fen);
        for (const m of historyVerbose) next.move(m.san);
        const moved = next.move(parts);
        if (moved) {
          setGame(next);
          setFen(next.fen());
          setLastMove({ from: moved.from, to: moved.to });
          playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
        }
      } finally {
        if (!cancelled) setBotThinking(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fen, mode, outcome.over, game, getBotMove, selectedBot, initialPosition.fen, historyVerbose, progress.soundEnabled]);

  const handleMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    if (outcome.over || botThinking) return false;
    if (mode === 'bot' && game.turn() !== 'w') return false;

    const next = new Chess(initialPosition.fen);
    for (const m of historyVerbose) next.move(m.san);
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
    setGame(next);
    setFen(next.fen());
    setLastMove({ from: moved.from, to: moved.to });
    playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
    return true;
  };

  const createOnline960Room = async () => {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerName: user?.name || 'Kỳ thủ 960',
        variant: 'chess960',
        chess960Id: posId,
        timeControl: '10+0',
      }),
    });
    const data = (await res.json()) as { room?: { code: string }; playerToken?: string; color?: string };
    if (!res.ok || !data.room || !data.playerToken) {
      pushToast('Không thể tạo phòng Cờ 960 lúc này.', 'error');
      return;
    }
    try {
      window.sessionStorage.setItem(
        `cv_room_${data.room.code}`,
        JSON.stringify({ token: data.playerToken, color: data.color, name: user?.name || 'Kỳ thủ 960' }),
      );
    } catch {
      // ignore
    }
    router.push(`/rooms/${data.room.code}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Cờ 960 (Fischer Random Chess)
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            960 thế cờ khởi đầu chuẩn FIDE Scharnagl — xóa bỏ học thuộc khai cuộc, tôn vinh tư duy sáng tạo thuần túy!
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPositionId(randomChess960Id())}
            className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>Quay thế cờ ngẫu nhiên</span>
          </button>
          <button
            type="button"
            onClick={() => void createOnline960Room()}
            className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span>Tạo phòng PvP 960</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,550px)_1fr] gap-6 items-start">
        <div className="space-y-3">
          <div className="cv-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono font-bold text-sm text-[var(--cv-gold)]">
                Thế cờ SP-#{posId} • Hàng cuối: {initialPosition.backRank}
              </div>
              <div className="text-xs text-[var(--cv-ink-muted)]">
                {botThinking
                  ? `${selectedBot.name} đang suy nghĩ...`
                  : initialPosition.standardCastling
                    ? 'Hỗ trợ đầy đủ nhập thành chuẩn.'
                    : 'Thế cờ phi tiêu chuẩn — chơi trực tiếp với Stockfish & 2 người.'}
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                aria-label="Xoay bàn cờ"
                className="cv-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <FlipVertical2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => loadPositionId(posId)}
                aria-label="Chơi lại thế cờ này"
                className="cv-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <ChessBoard
            fen={fen}
            orientation={orientation}
            interactive={!outcome.over && !botThinking}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={lastMove}
            onMove={handleMove}
          />

          {outcome.over && (
            <div className="cv-panel rounded-xl p-4 flex items-center justify-between gap-3 border-[var(--cv-gold)]">
              <div>
                <div className="font-bold text-base text-[var(--cv-gold)]">Kết quả: {outcome.result}</div>
                <div className="text-sm">{outcome.reasonVi}</div>
              </div>
              <Link
                href={`/analysis?fen=${encodeURIComponent(fen)}`}
                className="cv-btn-primary px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
              >
                <Cpu className="w-4 h-4" />
                <span>Phân tích</span>
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <h2 className="font-bold text-sm">Chọn mã số thế cờ (0 – 959)</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Number(idInput);
                if (!Number.isNaN(parsed)) loadPositionId(parsed);
              }}
              className="flex gap-2"
            >
              <input
                type="number"
                min={0}
                max={959}
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                aria-label="Mã số thế cờ 960"
                className="cv-panel-subtle flex-1 h-10 px-3 rounded-xl font-mono text-sm text-[var(--cv-ink)]"
              />
              <button type="submit" className="cv-btn-primary px-4 h-10 rounded-xl text-xs cursor-pointer">
                Áp dụng
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_IDS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => loadPositionId(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    posId === p.id ? 'cv-btn-primary' : 'cv-btn-secondary'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('bot')}
                className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'bot' ? 'cv-btn-primary' : 'cv-btn-secondary'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>Đấu Bot Stockfish</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('local')}
                className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === 'local' ? 'cv-btn-primary' : 'cv-btn-secondary'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>2 Người Cùng Máy</span>
              </button>
            </div>

            {mode === 'bot' && (
              <select
                aria-label="Chọn Bot AI Cờ 960"
                value={selectedBot.id}
                onChange={(e) => {
                  const found = BOT_PROFILES.find((b) => b.id === e.target.value);
                  if (found) setSelectedBot(found);
                }}
                className="cv-panel-subtle w-full h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                {BOT_PROFILES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.elo} Elo — {b.title})
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center justify-between pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)]">
                Biên bản ({historyVerbose.length})
              </h3>
              <Link
                href={`/analysis?fen=${encodeURIComponent(fen)}`}
                className="text-xs text-[var(--cv-emerald)] hover:underline"
              >
                Mở bàn phân tích →
              </Link>
            </div>
            <MoveList moves={historyVerbose.map((m, i) => ({ san: m.san, ply: i + 1 }))} currentPly={historyVerbose.length} />
          </div>
        </div>
      </div>
    </div>
  );
}
