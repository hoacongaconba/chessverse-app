'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Flame,
  Cpu,
  Trash2,
  LogOut,
  CloudUpload,
  Sparkles,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EloSparklineSvg } from '@/components/ui/EloSparklineSvg';
import { BOARD_THEMES, type BoardThemeKey } from '@/components/board/board-geometry';

interface DbGame {
  id: string;
  opponentName: string;
  opponentElo: number;
  result: string;
  outcome: string;
  openingName: string;
  movesCount: number;
  pgn: string;
  eloAfter: number;
  createdAt: string;
}

interface AccountStatsPayload {
  stats: {
    totalGames: number;
    wins: number;
    draws: number;
    losses: number;
    winRate: number;
    puzzlesSolved: number;
    lessonsCompleted: number;
    puzzleRushBest: number;
    coordBest: number;
  };
  preferences?: {
    boardTheme?: BoardThemeKey;
    soundEnabled?: boolean;
    showCoordinates?: boolean;
  };
  games: DbGame[];
}

export function AccountClient() {
  const { user, logout, loginDemo } = useAuth();
  const { progress, updateBoardPrefs, removeGame } = useLocalProgress();
  const { theme, toggleTheme } = useTheme();
  const { pushToast } = useToast();

  const [dbData, setDbData] = useState<AccountStatsPayload | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const loadAccountStats = async () => {
    if (!user) {
      setDbData(null);
      return;
    }
    const res = await fetch('/api/account/stats', { credentials: 'include' });
    if (res.ok) {
      const json = (await res.json()) as AccountStatsPayload;
      setDbData(json);
      if (json.preferences) {
        updateBoardPrefs({
          boardTheme: json.preferences.boardTheme,
          soundEnabled: json.preferences.soundEnabled,
          showCoordinates: json.preferences.showCoordinates,
        });
      }
    }
  };

  const persistBoardPrefs = (patch: { boardTheme?: BoardThemeKey; soundEnabled?: boolean; showCoordinates?: boolean }) => {
    updateBoardPrefs(patch);
    if (user) {
      void fetch('/api/account/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch),
      }).catch(() => {});
    }
  };

  useEffect(() => {
    void loadAccountStats();
  }, [user]);

  const gamesList = useMemo(() => {
    if (user && dbData) return dbData.games;
    return progress.games.map((g) => ({
      id: g.clientRefId,
      opponentName: g.opponentName,
      opponentElo: g.opponentElo,
      result: g.result,
      outcome: g.outcome,
      openingName: g.openingName,
      movesCount: g.movesCount,
      pgn: g.pgn,
      eloAfter: g.eloAfter,
      createdAt: g.createdAt,
    }));
  }, [user, dbData, progress.games]);

  const eloChartPoints = useMemo(() => {
    const ordered = [...gamesList].reverse();
    const pts = ordered.map((g, idx) => ({
      label: `V${idx + 1}`,
      elo: g.eloAfter,
    }));
    if (pts.length === 0) {
      return [
        { label: 'Bắt đầu', elo: 1200 },
        { label: 'Hiện tại', elo: user?.eloRating ?? progress.eloRating },
      ];
    }
    return [{ label: 'Gốc', elo: 1200 }, ...pts];
  }, [gamesList, user?.eloRating, progress.eloRating]);

  const handleSyncGuest = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const res = await fetch('/api/account/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          solvedPuzzles: progress.solvedPuzzles,
          completedLessons: progress.completedLessons,
          puzzleRushBest: progress.puzzleRushBest,
          coordBest: progress.coordBest,
          games: progress.games,
          blunderCards: progress.blunderCards,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        synced?: { games: number; puzzles: number; blunderCards?: number };
      };
      if (!res.ok) {
        pushToast(data.error || 'Không thể đồng bộ dữ liệu.', 'error');
      } else {
        pushToast(
          `Đã đồng bộ ${data.synced?.games ?? 0} ván cờ, ${data.synced?.puzzles ?? 0} câu đố & ${data.synced?.blunderCards ?? 0} thẻ sai lầm!`,
          'success',
        );
        await loadAccountStats();
      }
    } finally {
      setSyncing(false);
    }
  };

  const confirmDeleteGame = async () => {
    if (!deleteTargetId) return;
    if (user) {
      await fetch(`/api/account/games?id=${encodeURIComponent(deleteTargetId)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      await loadAccountStats();
    } else {
      removeGame(deleteTargetId);
    }
    setDeleteTargetId(null);
    pushToast('Đã xóa ván đấu khỏi lịch sử.', 'info');
  };

  const elo = user?.eloRating ?? progress.eloRating;
  const puzzleElo = user?.puzzleRating ?? progress.puzzleRating;
  const solvedCount = user && dbData ? dbData.stats.puzzlesSolved : progress.solvedPuzzles.length;
  const lessonsCount = user && dbData ? dbData.stats.lessonsCompleted : progress.completedLessons.length;
  const rushBest = user && dbData ? Math.max(dbData.stats.puzzleRushBest, progress.puzzleRushBest) : progress.puzzleRushBest;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            {user ? `Hồ sơ: ${user.name}` : 'Hồ sơ Khách (Lưu cục bộ)'}
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            {user
              ? `${user.email}${user.isDemo ? ' • Tài khoản Demo dùng chung' : ''}`
              : 'Mọi ván đấu và tiến độ của bạn đang được lưu tự động ngay trên thiết bị này.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {user ? (
            <>
              {!user.isDemo && (
                <button
                  type="button"
                  onClick={handleSyncGuest}
                  disabled={syncing}
                  className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>{syncing ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu khách vào tài khoản'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={async () => {
                  const res = await loginDemo();
                  if (res.ok) pushToast('Đã đăng nhập Kỳ Thủ Demo!', 'success');
                }}
                className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Dùng Demo 1 chạm</span>
              </button>
              <Link
                href="/login"
                className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center"
              >
                Đăng nhập / Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)] flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[var(--cv-gold)]" />
            <span>Elo Ước tính</span>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1 text-[var(--cv-ink)]">{elo}</div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Puzzle Elo</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1 text-[var(--cv-emerald)]">{puzzleElo}</div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Câu đố đã giải</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1 text-[var(--cv-ink)]">{solvedCount}</div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)]">Kỷ lục Puzzle Rush</div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1 text-[var(--cv-gold)]">{rushBest}</div>
        </div>
        <div className="cv-panel rounded-2xl p-4">
          <div className="text-xs text-[var(--cv-ink-muted)] flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span>Bài học hoàn tất</span>
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums mt-1 text-[var(--cv-ink)]">{lessonsCount}/10</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-6">
        {/* SVG Elo Chart */}
        <div className="cv-panel rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-base">Biểu đồ tiến bộ Elo (SVG thuần siêu nhẹ)</h2>
          <EloSparklineSvg points={eloChartPoints} />
        </div>

        {/* Preferences */}
        <div className="cv-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Settings className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span>Tùy chỉnh giao diện &amp; bàn cờ</span>
          </h2>

          <div className="space-y-2">
            <span className="text-xs text-[var(--cv-ink-muted)] block">Chủ đề bàn cờ</span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BOARD_THEMES) as BoardThemeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => persistBoardPrefs({ boardTheme: key })}
                  className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${
                    progress.boardTheme === key
                      ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)] font-semibold'
                      : 'bg-[var(--cv-surface-2)] border-[var(--cv-border)]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded border border-black/20 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${BOARD_THEMES[key].light} 50%, ${BOARD_THEMES[key].dark} 50%)`,
                    }}
                  />
                  <span className="truncate">{BOARD_THEMES[key].nameVi}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
            >
              Chế độ màu: {theme === 'dark' ? 'Tối (Obsidian)' : 'Sáng (Ivory)'}
            </button>
            <button
              type="button"
              onClick={() => persistBoardPrefs({ soundEnabled: !progress.soundEnabled })}
              className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
            >
              Âm thanh cờ: {progress.soundEnabled ? 'BẬT' : 'TẮT'}
            </button>
            <button
              type="button"
              onClick={() => persistBoardPrefs({ showCoordinates: !progress.showCoordinates })}
              className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
            >
              Tọa độ ô cờ: {progress.showCoordinates ? 'HIỆN' : 'ẨN'}
            </button>
          </div>
        </div>
      </div>

      {/* Saved Game History */}
      <div className="cv-panel rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-base">Lịch sử ván đấu ({gamesList.length})</h2>
        {gamesList.length === 0 ? (
          <p className="text-sm text-[var(--cv-ink-muted)] py-4">
            Chưa có ván đấu nào được lưu. Hãy hoàn thành một ván cờ ở mục{' '}
            <Link href="/play" className="text-[var(--cv-emerald)] underline">
              Chơi cờ
            </Link>
            !
          </p>
        ) : (
          <div className="divide-y divide-[var(--cv-border)]">
            {gamesList.map((g) => (
              <div key={g.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[var(--cv-ink)]">
                    vs {g.opponentName}{' '}
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--cv-surface-2)] ml-1">
                      {g.result}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--cv-ink-muted)]">
                    {g.openingName} • {g.movesCount} nước • Elo sau trận: <span className="font-mono">{g.eloAfter}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/analysis?pgn=${encodeURIComponent(g.pgn)}`}
                    className="cv-btn-secondary px-3 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 min-h-[40px]"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[var(--cv-emerald)]" />
                    <span>Phân tích</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(g.id)}
                    aria-label="Xóa ván cờ"
                    className="cv-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center text-[var(--cv-danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Xóa ván cờ này khỏi lịch sử?"
        description="Hành động này sẽ gỡ ván đấu khỏi danh sách lịch sử của bạn và không thể hoàn tác."
        confirmLabel="Xóa ván cờ"
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => void confirmDeleteGame()}
      />
    </div>
  );
}
