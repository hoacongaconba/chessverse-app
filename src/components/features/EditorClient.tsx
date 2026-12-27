'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Chess, DEFAULT_POSITION, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Cpu,
  FlipVertical2,
  Swords,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { PiecePalette, type PaletteTool } from '@/components/board/PiecePalette';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import {
  EDITOR_PRESETS,
  buildFenFromSetup,
  parseFenToSetup,
  validateEditorPosition,
  type CastlingFlags,
  type EditorBoardMap,
} from '@/lib/chess/board-editor';
import { createBlunderCard } from '@/lib/chess/blunder-vault';

export function EditorClient() {
  const router = useRouter();
  const { pushToast } = useToast();
  const { user } = useAuth();
  const { progress, saveBlunderCards } = useLocalProgress();

  const initial = useMemo(() => parseFenToSetup(DEFAULT_POSITION), []);
  const [board, setBoard] = useState<EditorBoardMap>(initial.board);
  const [turn, setTurn] = useState<Color>('w');
  const [castling, setCastling] = useState<CastlingFlags>(initial.castling);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [tool, setTool] = useState<PaletteTool>({ kind: 'piece', color: 'w', type: 'q' });

  // Custom flashcard authoring step (user picks 1 legal solution move directly on board)
  const [authoringSolution, setAuthoringSolution] = useState(false);
  const [cardLabel, setCardLabel] = useState('Thế cờ tự xếp');

  const fen = useMemo(() => buildFenFromSetup(board, turn, castling, '-'), [board, turn, castling]);
  const validation = useMemo(() => validateEditorPosition(fen), [fen]);

  const loadPreset = (presetFen: string) => {
    const parsed = parseFenToSetup(presetFen);
    setBoard(parsed.board);
    setTurn(parsed.turn);
    setCastling(parsed.castling);
    setAuthoringSolution(false);
  };

  const handleSquareClick = (sq: Square) => {
    if (authoringSolution) return;
    setBoard((prev) => {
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

  const handleSolutionMove = (
    from: Square,
    to: Square,
    promotion?: Exclude<PieceSymbol, 'p' | 'k'>,
  ) => {
    if (!authoringSolution || !validation.valid) return false;
    const chess = new Chess(fen);
    let moved = null;
    try {
      moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!moved) return false;

    const uci = `${moved.from}${moved.to}${moved.promotion ?? ''}`;
    const card = createBlunderCard({
      fenBefore: fen,
      moverColor: turn,
      playedSan: '',
      playedQuality: 'custom',
      bestMoveUci: uci,
      bestMoveSan: moved.san,
      cpLoss: 0,
      openingName: 'Thế cờ tùy chỉnh',
      sourceLabel: cardLabel.trim() || 'Thế cờ tự xếp',
    });

    saveBlunderCards([card]);
    if (user) {
      void fetch('/api/account/blunders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(card),
      }).catch(() => {});
    }

    setAuthoringSolution(false);
    pushToast(`Đã lưu thẻ ôn tập (đáp án ${moved.san}) vào Sổ Sai Lầm!`, 'success');
    return true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Bàn Xếp Quân Tự Do (Board Editor)
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Xếp nhanh mọi thế cờ, kiểm tra luật hợp lệ và gửi 1 chạm sang Phân tích Stockfish, Đấu Bot hoặc Sổ Sai Lầm.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
          className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FlipVertical2 className="w-4 h-4" />
          <span>Xoay bàn cờ</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,540px)_1fr] gap-6 items-start">
        <div className="space-y-3">
          {authoringSolution && (
            <div className="cv-panel rounded-xl p-3 border-[var(--cv-emerald)]/60 bg-[var(--cv-emerald-soft)] text-xs text-[var(--cv-emerald)] font-semibold flex items-center justify-between gap-2">
              <span>Chế độ chọn đáp án: Hãy đi 1 nước đúng trên bàn cờ để lưu thành thẻ ôn tập!</span>
              <button
                type="button"
                onClick={() => setAuthoringSolution(false)}
                className="underline cursor-pointer shrink-0"
              >
                Hủy
              </button>
            </div>
          )}

          <ChessBoard
            fen={fen}
            orientation={orientation}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            interactive={authoringSolution && validation.valid}
            onSquareClick={authoringSolution ? undefined : handleSquareClick}
            onMove={authoringSolution ? handleSolutionMove : undefined}
          />

          <div className="cv-panel rounded-xl p-3 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={fen}
              aria-label="Chuỗi FEN đã tạo"
              className="cv-panel-subtle flex-1 h-9 px-3 rounded-lg font-mono text-xs text-[var(--cv-ink)]"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(fen);
                  pushToast('Đã sao chép FEN.', 'success');
                } catch {
                  pushToast('Không thể sao chép FEN.', 'error');
                }
              }}
              aria-label="Sao chép FEN"
              className="cv-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {/* Palette */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-bold text-[var(--cv-ink)]">Chọn quân để đặt lên bàn</h2>
            <PiecePalette
              selected={tool}
              onSelect={(t) => {
                setAuthoringSolution(false);
                setTool(t);
              }}
              onClearBoard={() => {
                setAuthoringSolution(false);
                setBoard({});
              }}
            />

            <div className="pt-2 border-t border-[var(--cv-border)] space-y-2">
              <div className="text-xs font-medium text-[var(--cv-ink-muted)]">Thế cờ mẫu nhanh</div>
              <div className="flex flex-wrap gap-1.5">
                {EDITOR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => loadPreset(p.fen)}
                    className="cv-btn-secondary px-2.5 py-1.5 rounded-lg text-xs cursor-pointer"
                  >
                    {p.labelVi}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Turn & Castling */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-[var(--cv-ink-muted)]">Lượt đi</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTurn('w')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      turn === 'w' ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    Quân Trắng đi
                  </button>
                  <button
                    type="button"
                    onClick={() => setTurn('b')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      turn === 'b' ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    Quân Đen đi
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-medium text-[var(--cv-ink-muted)]">Quyền nhập thành</div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {(
                    [
                      ['K', 'Trắng O-O'],
                      ['Q', 'Trắng O-O-O'],
                      ['k', 'Đen O-O'],
                      ['q', 'Đen O-O-O'],
                    ] as const
                  ).map(([flag, label]) => (
                    <label key={flag} className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={castling[flag]}
                        onChange={(e) => setCastling((c) => ({ ...c, [flag]: e.target.checked }))}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {validation.valid ? (
              <div className="rounded-xl p-2.5 bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] text-xs flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Thế cờ hợp lệ 100% — sẵn sàng phân tích hoặc thi đấu!</span>
              </div>
            ) : (
              <div role="alert" className="rounded-xl p-2.5 bg-[var(--cv-danger-soft)] text-[var(--cv-danger)] text-xs space-y-1">
                {validation.errors.map((err) => (
                  <div key={err} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3 One-Tap Actions */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="grid sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!validation.valid}
                onClick={() => router.push(`/analysis?fen=${encodeURIComponent(fen)}`)}
                className="cv-btn-primary py-2.5 px-4 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Cpu className="w-4 h-4" />
                <span>Phân tích Stockfish</span>
              </button>
              <button
                type="button"
                disabled={!validation.valid}
                onClick={() => router.push(`/play?fen=${encodeURIComponent(fen)}`)}
                className="cv-btn-secondary py-2.5 px-4 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Swords className="w-4 h-4 text-[var(--cv-emerald)]" />
                <span>Đấu Bot từ thế này</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--cv-border)] flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={cardLabel}
                onChange={(e) => setCardLabel(e.target.value)}
                placeholder="Tên thẻ ôn tập..."
                className="cv-panel-subtle flex-1 min-w-[160px] h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)]"
              />
              <button
                type="button"
                disabled={!validation.valid}
                onClick={() => setAuthoringSolution(true)}
                className="cv-btn-secondary px-3.5 h-10 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Archive className="w-4 h-4 text-[var(--cv-gold)]" />
                <span>Chọn 1 nước đáp án &amp; Lưu Sổ</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
