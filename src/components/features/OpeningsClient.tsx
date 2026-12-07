'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess, type Square } from 'chess.js';
import { BookOpen, Cpu, RotateCcw, Undo2, Search } from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';
import { OPENINGS_TREE, type OpeningBookMove, type OpeningEntry } from '@/data/openings-tree';

export function OpeningsClient() {
  const { progress } = useLocalProgress();
  const { setBoardState } = useBoardContext();

  const [movesSan, setMovesSan] = useState<string[]>([]);
  const [fen, setFen] = useState(() => new Chess().fen());
  const [sourceLabel, setSourceLabel] = useState('ChessVerse ECO Master Tree');
  const [matchedOpening, setMatchedOpening] = useState<OpeningEntry | null>(null);
  const [bookMoves, setBookMoves] = useState<OpeningBookMove[]>([]);
  const [search, setSearch] = useState('');
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'white_win' | 'eco'>('popular');

  useEffect(() => {
    setBoardState({
      fen,
      movesSan,
      pageLabel: matchedOpening ? `Khai cuộc: ${matchedOpening.nameVi}` : 'Thư viện Khai cuộc',
    });
  }, [fen, movesSan, matchedOpening, setBoardState]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ fen, moves: movesSan.join(',') });
    void fetch(`/api/chess/openings?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            source?: string;
            matchedOpening?: OpeningEntry | null;
            moves?: OpeningBookMove[];
          } | null,
        ) => {
          if (!cancelled && d) {
            setSourceLabel(d.source || 'ChessVerse ECO Master Tree');
            setMatchedOpening(d.matchedOpening ?? null);
            setBookMoves(d.moves ?? []);
          }
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [fen, movesSan]);

  const applySanSequence = (seq: string[]) => {
    const chess = new Chess();
    const valid: string[] = [];
    for (const san of seq) {
      try {
        const m = chess.move(san);
        if (m) valid.push(m.san);
      } catch {
        break;
      }
    }
    setMovesSan(valid);
    setFen(chess.fen());
  };

  const handleBoardMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
    const chess = new Chess(fen);
    try {
      const m = chess.move({ from, to, promotion: promotion ?? 'q' });
      if (!m) return false;
      setMovesSan((prev) => [...prev, m.san]);
      setFen(chess.fen());
      return true;
    } catch {
      return false;
    }
  };

  const families = useMemo(
    () => Array.from(new Set(OPENINGS_TREE.map((o) => o.family))),
    [],
  );

  const filteredOpenings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OPENINGS_TREE.filter((op) => {
      if (familyFilter !== 'all' && op.family !== familyFilter) return false;
      if (q && !`${op.eco} ${op.name} ${op.nameVi} ${op.summaryVi}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'white_win') return b.whiteWinPct - a.whiteWinPct;
      if (sortBy === 'eco') return a.eco.localeCompare(b.eco);
      return b.masterGames - a.masterGames;
    });
  }, [search, familyFilter, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Thư Viện Khai Cuộc (Opening Explorer)</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Khám phá cây khai cuộc ECO A00–E99 kèm tỷ lệ Thắng/Hòa/Thua thực chiến của các Đại kiện tướng ({sourceLabel}).
          </p>
        </div>
        <Link
          href={`/analysis?fen=${encodeURIComponent(fen)}`}
          className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
        >
          <Cpu className="w-4 h-4" />
          <span>Phân tích thế cờ này</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,500px)_1fr] gap-6 items-start">
        {/* Left: Interactive Explorer Board */}
        <div className="space-y-3">
          <div className="cv-panel rounded-xl px-4 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold text-sm text-[var(--cv-ink)] truncate">
                {matchedOpening ? `${matchedOpening.eco} — ${matchedOpening.nameVi}` : 'Thế cờ khởi đầu'}
              </div>
              <div className="font-mono text-xs text-[var(--cv-ink-muted)] truncate">
                {movesSan.length > 0 ? movesSan.join(' ') : 'Đi quân trên bàn cờ hoặc chọn nước tiếp theo bên cạnh'}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => applySanSequence(movesSan.slice(0, -1))}
                disabled={movesSan.length === 0}
                aria-label="Lùi 1 nước"
                className="cv-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => applySanSequence([])}
                aria-label="Đặt lại"
                className="cv-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <ChessBoard
            fen={fen}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            onMove={handleBoardMove}
          />

          {matchedOpening && (
            <div className="cv-panel rounded-2xl p-4 space-y-2">
              <p className="text-sm text-[var(--cv-ink)]">{matchedOpening.summaryVi}</p>
              <ul className="space-y-1 text-xs text-[var(--cv-ink-muted)] list-disc list-inside">
                {matchedOpening.keyIdeasVi.map((idea) => (
                  <li key={idea}>{idea}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right: Next Move Tree + Opening Directory */}
        <div className="space-y-4">
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--cv-emerald)]" />
              <span>Các nước tiếp theo phổ biến của Master</span>
            </h2>
            {bookMoves.length === 0 ? (
              <p className="text-xs text-[var(--cv-ink-muted)]">
                Đã ra khỏi cây khai cuộc cơ sở — bạn có thể bấm &ldquo;Phân tích thế cờ này&rdquo; để Stockfish đánh giá sâu hơn.
              </p>
            ) : (
              <div className="space-y-2">
                {bookMoves.map((m) => {
                  const total = Math.max(1, m.white + m.draws + m.black);
                  const wPct = Math.round((m.white / total) * 100);
                  const dPct = Math.round((m.draws / total) * 100);
                  const bPct = Math.max(0, 100 - wPct - dPct);
                  return (
                    <button
                      key={m.san}
                      type="button"
                      onClick={() => applySanSequence([...movesSan, m.san])}
                      className="w-full cv-panel-subtle rounded-xl px-3.5 py-2.5 hover:border-[var(--cv-emerald)] transition-colors flex items-center gap-3 cursor-pointer"
                    >
                      <span className="font-mono font-bold text-sm w-14 text-left text-[var(--cv-ink)]">
                        {m.san}
                      </span>
                      <span className="font-mono text-xs text-[var(--cv-ink-muted)] tabular-nums w-20 text-left">
                        {total.toLocaleString('vi-VN')}
                      </span>
                      <div className="flex-1 h-5 rounded-md overflow-hidden flex text-[10px] font-mono font-bold tabular-nums">
                        <div
                          style={{ width: `${wPct}%` }}
                          className="bg-[#eef4f1] text-[#111c18] flex items-center justify-center"
                        >
                          {wPct >= 15 ? `${wPct}%` : ''}
                        </div>
                        <div
                          style={{ width: `${dPct}%` }}
                          className="bg-[#647a71] text-white flex items-center justify-center"
                        >
                          {dPct >= 15 ? `${dPct}%` : ''}
                        </div>
                        <div
                          style={{ width: `${bPct}%` }}
                          className="bg-[#1b2421] text-[#eef4f1] flex items-center justify-center"
                        >
                          {bPct >= 15 ? `${bPct}%` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Searchable Opening Catalog */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cv-ink-muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm Sicilian, Ruy Lopez, C50..."
                  className="cv-panel-subtle w-full h-10 pl-8 pr-3 rounded-xl text-xs text-[var(--cv-ink)]"
                />
              </div>
              <select
                aria-label="Lọc nhóm khai cuộc"
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value)}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="all">Tất cả nhóm</option>
                {families.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sắp xếp khai cuộc"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'popular' | 'white_win' | 'eco')}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="popular">Phổ biến nhất</option>
                <option value="white_win">Tỷ lệ Trắng thắng cao</option>
                <option value="eco">Mã ECO (A → E)</option>
              </select>
            </div>

            <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
              {filteredOpenings.map((op) => (
                <button
                  key={op.eco + op.name}
                  type="button"
                  onClick={() => applySanSequence(op.movesSan)}
                  className="w-full text-left cv-panel-subtle rounded-xl p-3 hover:border-[var(--cv-emerald)] transition-colors flex items-center justify-between gap-3 cursor-pointer card-virtual"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cv-ink)] truncate">
                      <span className="font-mono text-[var(--cv-gold)] mr-1.5">{op.eco}</span>
                      {op.nameVi}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--cv-ink-muted)] truncate">
                      {op.movesSan.join(' ')}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--cv-ink-muted)] tabular-nums shrink-0">
                    {op.whiteWinPct}/{op.drawPct}/{op.blackWinPct}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
