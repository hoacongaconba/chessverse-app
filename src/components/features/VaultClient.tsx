'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import {
  Archive,
  CheckCircle2,
  Cpu,
  Eye,
  Flame,
  PenSquare,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ChessBoard, type BoardArrow } from '@/components/board/ChessBoard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';
import {
  applySpacedRepetitionResult,
  getDueBlunderCards,
  type BlunderCardItem,
  type BlunderQuality,
} from '@/lib/chess/blunder-vault';
import { uciToMoveParts } from '@/lib/chess/notation';
import { playChessSound } from '@/lib/chess/sound';

const QUALITY_LABELS: Record<BlunderQuality, { label: string; bg: string; fg: string }> = {
  blunder: { label: 'Ngớ ngẩn ??', bg: '#ca3431', fg: '#ffffff' },
  miss: { label: 'Bỏ lỡ ×', bg: '#e85d56', fg: '#ffffff' },
  mistake: { label: 'Sai lầm ?', bg: '#e58f2a', fg: '#ffffff' },
  custom: { label: 'Thẻ tự tạo', bg: '#059669', fg: '#ffffff' },
};

const BOX_LABELS = ['Hộp 0 (Mới)', 'Hộp 1 (1 ngày)', 'Hộp 2 (3 ngày)', 'Hộp 3 (7 ngày)', 'Hộp 4 (14 ngày)', 'Hộp 5 (Thành thạo)'];

export function VaultClient() {
  const { user } = useAuth();
  const { progress, reviewBlunderCard, removeBlunderCard } = useLocalProgress();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<'review' | 'library'>('review');
  const [cloudCards, setCloudCards] = useState<BlunderCardItem[] | null>(null);
  const [filter, setFilter] = useState<'all' | BlunderQuality | 'mastered'>('all');
  const [practiceCardId, setPracticeCardId] = useState<string | null>(null);
  const [usedHint, setUsedHint] = useState(false);
  const [attemptState, setAttemptState] = useState<'idle' | 'wrong' | 'solved'>('idle');
  const [deleteTarget, setDeleteTarget] = useState<BlunderCardItem | null>(null);

  const loadCloudCards = useCallback(async () => {
    if (!user) {
      setCloudCards(null);
      return;
    }
    try {
      const res = await fetch('/api/account/blunders', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as { cards?: BlunderCardItem[] };
        setCloudCards(data.cards ?? []);
      }
    } catch {
      // Fallback gracefully to local cards
    }
  }, [user]);

  useEffect(() => {
    void loadCloudCards();
  }, [loadCloudCards]);

  const cards = useMemo(
    () => (user && cloudCards !== null ? cloudCards : progress.blunderCards),
    [user, cloudCards, progress.blunderCards],
  );

  const dueCards = useMemo(() => getDueBlunderCards(cards), [cards]);
  const masteredCount = useMemo(() => cards.filter((c) => c.box >= 3).length, [cards]);

  const activeCard = useMemo(() => {
    if (practiceCardId) {
      const found = cards.find((c) => c.id === practiceCardId);
      if (found) return found;
    }
    return dueCards[0] ?? cards[0] ?? null;
  }, [practiceCardId, cards, dueCards]);

  useEffect(() => {
    setUsedHint(false);
    setAttemptState('idle');
  }, [activeCard?.id]);

  useEffect(() => {
    if (!activeCard) return;
    setBoardState({
      fen: activeCard.fenBefore,
      movesSan: [],
      bestMoveUci: usedHint || attemptState === 'solved' ? activeCard.bestMoveUci : null,
      pageLabel: 'Sổ Sai Lầm Cá Nhân (Spaced Repetition)',
    });
  }, [activeCard, usedHint, attemptState, setBoardState]);

  const persistReview = async (card: BlunderCardItem, solvedCleanly: boolean) => {
    if (user && cloudCards !== null) {
      setCloudCards((prev) =>
        (prev ?? []).map((c) => (c.id === card.id ? applySpacedRepetitionResult(c, solvedCleanly) : c)),
      );
      try {
        const res = await fetch(`/api/account/blunders/${encodeURIComponent(card.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ solvedCleanly }),
        });
        if (res.ok) {
          const data = (await res.json()) as { card?: BlunderCardItem };
          if (data.card) {
            setCloudCards((prev) => (prev ?? []).map((c) => (c.id === card.id ? data.card! : c)));
          }
        }
      } catch {
        // Optimistic update already reflected
      }
    } else {
      reviewBlunderCard(card.id, solvedCleanly);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    if (practiceCardId === targetId) setPracticeCardId(null);

    if (user && cloudCards !== null) {
      setCloudCards((prev) => (prev ?? []).filter((c) => c.id !== targetId));
      await fetch(`/api/account/blunders/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
        credentials: 'include',
      }).catch(() => {});
    } else {
      removeBlunderCard(targetId);
    }
    pushToast('Đã xóa thẻ khỏi Sổ Sai Lầm.', 'info');
  };

  const handleMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    if (!activeCard || attemptState === 'solved') return false;
    const chess = new Chess(activeCard.fenBefore);
    let moved = null;
    try {
      moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!moved) return false;

    const uci = `${moved.from}${moved.to}${moved.promotion ?? ''}`.toLowerCase();
    const isCorrect = uci === activeCard.bestMoveUci.toLowerCase() || chess.isCheckmate();

    if (isCorrect) {
      playChessSound('capture', progress.soundEnabled);
      setAttemptState('solved');
      const solvedCleanly = !usedHint && attemptState !== 'wrong';
      void persistReview(activeCard, solvedCleanly);
      pushToast(
        solvedCleanly
          ? `Tuyệt vời! Nâng lên ${BOX_LABELS[Math.min(5, activeCard.box + 1)]}.`
          : 'Chính xác! Thẻ sẽ được ôn lại sớm để bạn nhớ chắc hơn.',
        'success',
      );
      return true;
    }

    playChessSound('check', progress.soundEnabled);
    setAttemptState('wrong');
    void persistReview(activeCard, false);
    pushToast(
      `Chưa phải nước mạnh nhất${activeCard.playedSan && moved.san === activeCard.playedSan ? ' (đây chính là nước sai lúc trước!)' : ''}. Hãy thử lại!`,
      'error',
    );
    return false;
  };

  const hintArrow: BoardArrow[] = useMemo(() => {
    if (!activeCard || (!usedHint && attemptState !== 'solved')) return [];
    const parts = uciToMoveParts(activeCard.bestMoveUci);
    if (!parts) return [];
    return [{ from: parts.from as Square, to: parts.to as Square, color: 'rgba(16, 185, 129, 0.9)' }];
  }, [activeCard, usedHint, attemptState]);

  const filteredLibrary = useMemo(() => {
    return cards.filter((c) => {
      if (filter === 'all') return true;
      if (filter === 'mastered') return c.box >= 3;
      return c.playedQuality === filter;
    });
  }, [cards, filter]);

  const boardFen = useMemo(() => {
    if (!activeCard) return '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
    if (attemptState !== 'solved') return activeCard.fenBefore;
    try {
      const chess = new Chess(activeCard.fenBefore);
      const parts = uciToMoveParts(activeCard.bestMoveUci);
      if (parts) {
        chess.move({
          from: parts.from as Square,
          to: parts.to as Square,
          promotion: (parts.promotion as Exclude<PieceSymbol, 'p' | 'k'>) ?? 'q',
        });
      }
      return chess.fen();
    } catch {
      return activeCard.fenBefore;
    }
  }, [activeCard, attemptState]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Sổ Sai Lầm Cá Nhân (Spaced Repetition)
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Biến mọi sai lầm trong ván đấu thành thẻ ôn lặp ngắt quãng kiểu Anki — luyện đúng điểm yếu của riêng bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/analysis" className="cv-btn-primary px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5">
            <Cpu className="w-4 h-4" />
            <span>Mở Phân tích &amp; Gom sai lầm</span>
          </Link>
          <Link href="/editor" className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs font-medium min-h-[44px] inline-flex items-center gap-1.5">
            <PenSquare className="w-4 h-4" />
            <span>Tạo thẻ từ Xếp cờ</span>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Cần ôn hôm nay</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[var(--cv-gold)] mt-1">
            {dueCards.length}
          </div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Tổng thẻ đã lưu</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[var(--cv-ink)] mt-1">
            {cards.length}
          </div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Đã thuộc (Hộp 3+)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[var(--cv-emerald)] mt-1">
            {masteredCount}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('review')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'review' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>Ôn tập ngay ({dueCards.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('library')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'library' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Archive className="w-4 h-4" />
          <span>Kho thẻ đã lưu ({cards.length})</span>
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="cv-panel rounded-2xl p-8 text-center space-y-4">
          <Sparkles className="w-10 h-10 text-[var(--cv-gold)] mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[var(--cv-ink)]">Sổ Sai Lầm đang trống</h2>
            <p className="text-sm text-[var(--cv-ink-muted)]">
              Hãy vào trang <strong>Phân tích (/analysis)</strong>, chạy <strong>Đánh giá toàn ván</strong> (hoặc bấm <em>Ván mẫu Thiên tài !!</em>) rồi bấm <strong>Lưu vào Sổ Sai Lầm</strong>, hoặc tự tạo thế cờ khó tại <strong>Xếp Quân (/editor)</strong>.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/analysis" className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold">
              Đi tới Phân tích ngay
            </Link>
            <Link href="/editor" className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs font-medium">
              Tự tạo thẻ trên Bàn Xếp Quân
            </Link>
          </div>
        </div>
      ) : tab === 'review' && activeCard ? (
        <div className="grid lg:grid-cols-[minmax(0,540px)_1fr] gap-6 items-start">
          <ChessBoard
            fen={boardFen}
            orientation={activeCard.moverColor}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            arrows={hintArrow}
            disabled={attemptState === 'solved'}
            onMove={handleMove}
          />

          <div className="cv-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="px-2.5 py-1 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: QUALITY_LABELS[activeCard.playedQuality].bg,
                  color: QUALITY_LABELS[activeCard.playedQuality].fg,
                }}
              >
                {QUALITY_LABELS[activeCard.playedQuality].label}
              </span>
              <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-[var(--cv-surface-2)] text-[var(--cv-ink-secondary)]">
                {BOX_LABELS[activeCard.box] ?? `Hộp ${activeCard.box}`}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[var(--cv-ink)]">
                Lượt quân {activeCard.moverColor === 'w' ? 'Trắng' : 'Đen'} — Tìm nước tốt nhất!
              </h2>
              <p className="text-xs text-[var(--cv-ink-muted)]">
                Nguồn: <strong>{activeCard.sourceLabel}</strong> • {activeCard.openingName}
              </p>
              {activeCard.playedSan && (
                <p className="text-xs text-[var(--cv-danger)]">
                  Lần trước bạn đã đi <strong className="font-mono">{activeCard.playedSan}</strong>
                  {activeCard.cpLoss > 0 ? ` (mất ~${(activeCard.cpLoss / 100).toFixed(1)} điểm)` : ''}.
                </p>
              )}
            </div>

            {attemptState === 'solved' && (
              <div className="rounded-xl p-3 bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] text-xs flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Chính xác! Nước đúng là <strong className="font-mono">{activeCard.bestMoveSan}</strong>.
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {attemptState !== 'solved' ? (
                <button
                  type="button"
                  onClick={() => setUsedHint(true)}
                  className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[42px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>{usedHint ? `Đáp án: ${activeCard.bestMoveSan}` : 'Xem gợi ý mũi tên'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const nextCard = dueCards.find((c) => c.id !== activeCard.id) ?? cards.find((c) => c.id !== activeCard.id);
                    if (nextCard) {
                      setPracticeCardId(nextCard.id);
                    } else {
                      setAttemptState('idle');
                      setUsedHint(false);
                    }
                  }}
                  className="cv-btn-primary px-4 py-2 rounded-xl text-xs font-semibold min-h-[42px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Thẻ tiếp theo →</span>
                </button>
              )}

              <Link
                href={`/analysis?fen=${encodeURIComponent(activeCard.fenBefore)}`}
                className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[42px] inline-flex items-center gap-1.5"
              >
                <Cpu className="w-4 h-4" />
                <span>Mở phân tích sâu</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ['blunder', 'Ngớ ngẩn ??'],
                ['miss', 'Bỏ lỡ ×'],
                ['mistake', 'Sai lầm ?'],
                ['custom', 'Thẻ tự tạo'],
                ['mastered', 'Đã thuộc (3+)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                  filter === key ? 'cv-btn-primary' : 'cv-btn-secondary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredLibrary.map((c) => (
              <div key={c.id} className="cv-panel rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: QUALITY_LABELS[c.playedQuality].bg,
                        color: QUALITY_LABELS[c.playedQuality].fg,
                      }}
                    >
                      {QUALITY_LABELS[c.playedQuality].label}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--cv-ink-muted)]">
                      Hộp {c.box}/5 • {c.solvedCount}/{c.attempts}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[var(--cv-ink)] truncate">{c.sourceLabel}</div>
                  <div className="text-xs text-[var(--cv-ink-muted)]">
                    Quân {c.moverColor === 'w' ? 'Trắng' : 'Đen'}
                    {c.playedSan ? ` • Đã đi: ${c.playedSan}` : ''} • Đáp án:{' '}
                    <strong className="font-mono text-[var(--cv-emerald)]">{c.bestMoveSan}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--cv-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeCardId(c.id);
                      setTab('review');
                    }}
                    className="cv-btn-primary flex-1 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Ôn thẻ này
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    aria-label="Xóa thẻ"
                    className="cv-btn-secondary w-9 h-9 rounded-xl flex items-center justify-center text-[var(--cv-danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa thẻ khỏi Sổ Sai Lầm?"
        description="Thẻ ôn tập này và lịch sử lặp lại của nó sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa thẻ"
        destructive
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
