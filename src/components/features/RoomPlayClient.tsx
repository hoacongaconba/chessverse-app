'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  Copy,
  Flag,
  Handshake,
  FlipVertical2,
  Cpu,
  Users,
  ArrowLeft,
  Eye,
  Focus,
} from 'lucide-react';
import { ChessBoard, type PremoveSpec } from '@/components/board/ChessBoard';
import { MoveList } from '@/components/board/MoveList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useZenMode } from '@/hooks/useZenMode';
import { playChessSound } from '@/lib/chess/sound';

interface RoomState {
  code: string;
  variant: string;
  chess960Id: number | null;
  startFen: string;
  fen: string;
  pgn: string;
  timeControl: string;
  initialMs: number;
  incMs: number;
  whiteName: string;
  blackName: string | null;
  whiteMs: number;
  blackMs: number;
  status: 'waiting' | 'active' | 'finished';
  result: string;
  reasonVi: string;
  version: number;
}

function formatMs(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function RoomPlayClient({ code }: { code: string }) {
  const normalizedCode = code.trim().toUpperCase();
  const { user } = useAuth();
  const { progress } = useLocalProgress();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();
  const { zen, toggleZen } = useZenMode();

  const [room, setRoom] = useState<RoomState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [playerToken, setPlayerToken] = useState<string | null>(null);
  const [myColor, setMyColor] = useState<'w' | 'b' | 'spectator'>('spectator');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [queuedPremove, setQueuedPremove] = useState<PremoveSpec | null>(null);
  const [joinName, setJoinName] = useState('');
  const [joining, setJoining] = useState(false);
  const [resignConfirm, setResignConfirm] = useState(false);

  // Restore saved seat token from sessionStorage
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(`cv_room_${normalizedCode}`);
      if (saved) {
        const parsed = JSON.parse(saved) as { token?: string; color?: 'w' | 'b' };
        if (parsed.token && (parsed.color === 'w' || parsed.color === 'b')) {
          setPlayerToken(parsed.token);
          setMyColor(parsed.color);
          setOrientation(parsed.color);
        }
      }
    } catch {
      // ignore
    }
  }, [normalizedCode]);

  useEffect(() => {
    if (user?.name && !joinName) setJoinName(user.name);
  }, [user?.name, joinName]);

  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(normalizedCode)}`, { cache: 'no-store' });
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { room: RoomState };
        setRoom((prev) => {
          if (prev && prev.version !== data.room.version) {
            playChessSound(data.room.status === 'finished' ? 'end' : 'move', progress.soundEnabled);
          }
          return data.room;
        });
      }
    } catch {
      // transient network blip ignored on poll
    }
  }, [normalizedCode, progress.soundEnabled]);

  useEffect(() => {
    void fetchRoom();
  }, [fetchRoom]);

  // Poll every 1.5s while waiting or active
  useEffect(() => {
    if (notFound || room?.status === 'finished') return;
    const timer = setInterval(() => {
      void fetchRoom();
    }, 1500);
    return () => clearInterval(timer);
  }, [fetchRoom, notFound, room?.status]);

  const movesVerbose = useMemo(() => {
    if (!room) return [] as Move[];
    try {
      const c = new Chess(room.startFen);
      if (room.pgn) c.loadPgn(room.pgn);
      return c.history({ verbose: true }) as Move[];
    } catch {
      return [];
    }
  }, [room]);

  useEffect(() => {
    if (!room) return;
    setBoardState({
      fen: room.fen,
      movesSan: movesVerbose.map((m) => m.san),
      pageLabel: `Phòng PvP #${room.code}`,
    });
  }, [room, movesVerbose, setBoardState]);

  const handleJoinAsBlack = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = joinName.trim() || user?.name || 'Kỳ thủ Đen';
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(normalizedCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name }),
      });
      const data = (await res.json()) as {
        room?: RoomState;
        playerToken?: string;
        color?: 'b';
        error?: string;
      };
      if (!res.ok || !data.room || !data.playerToken) {
        pushToast(data.error || 'Không thể tham gia phòng.', 'error');
        return;
      }
      setRoom(data.room);
      setPlayerToken(data.playerToken);
      setMyColor('b');
      setOrientation('b');
      try {
        window.sessionStorage.setItem(
          `cv_room_${normalizedCode}`,
          JSON.stringify({ token: data.playerToken, color: 'b', name }),
        );
      } catch {
        // ignore
      }
      pushToast('Đã tham gia phòng với Quân Đen — trận đấu bắt đầu!', 'success');
    } finally {
      setJoining(false);
    }
  };

  const handleMove = useCallback(
    async (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
      if (!room || !playerToken || myColor === 'spectator' || room.status !== 'active') return false;
      const turn = room.fen.split(' ')[1] === 'b' ? 'b' : 'w';
      if (turn !== myColor) return false;

      const res = await fetch(`/api/rooms/${encodeURIComponent(normalizedCode)}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerToken,
          action: 'move',
          from,
          to,
          promotion,
          expectedVersion: room.version,
        }),
      });
      const data = (await res.json()) as { room?: RoomState; error?: string };
      if (!res.ok) {
        pushToast(data.error || 'Nước đi không hợp lệ.', 'error');
        if (data.room) setRoom(data.room);
        return false;
      }
      if (data.room) {
        setRoom(data.room);
        setQueuedPremove(null);
        playChessSound(data.room.status === 'finished' ? 'end' : 'move', progress.soundEnabled);
      }
      return true;
    },
    [room, playerToken, myColor, normalizedCode, pushToast, progress.soundEnabled],
  );

  useEffect(() => {
    if (!queuedPremove || !room || room.status !== 'active' || myColor === 'spectator') return;
    const turn = room.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    if (turn !== myColor) return;
    const pm = queuedPremove;
    setQueuedPremove(null);
    void handleMove(pm.from, pm.to, pm.promotion);
  }, [queuedPremove, room, myColor, handleMove]);

  const sendRoomAction = async (action: 'resign' | 'draw') => {
    if (!room || !playerToken) return;
    const res = await fetch(`/api/rooms/${encodeURIComponent(normalizedCode)}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerToken, action }),
    });
    const data = (await res.json()) as { room?: RoomState; error?: string };
    if (res.ok && data.room) {
      setRoom(data.room);
      pushToast(data.room.reasonVi || 'Đã cập nhật kết quả.', 'info');
    } else {
      pushToast(data.error || 'Không thể thực hiện thao tác.', 'error');
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.href : `/rooms/${normalizedCode}`;
      await navigator.clipboard.writeText(url);
      pushToast(`Đã sao chép link mời phòng #${normalizedCode}!`, 'success');
    } catch {
      pushToast(`Mã phòng của bạn: ${normalizedCode}`, 'info');
    }
  };

  if (notFound) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="text-2xl font-bold">Không tìm thấy phòng #{normalizedCode}</h1>
        <p className="text-sm text-[var(--cv-ink-muted)]">
          Mã phòng không tồn tại hoặc đã hết hạn. Bạn có thể tạo phòng mới trong sảnh PvP.
        </p>
        <Link href="/rooms" className="cv-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm">
          <ArrowLeft className="w-4 h-4" />
          <span>Về sảnh Phòng PvP</span>
        </Link>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 text-sm text-[var(--cv-ink-muted)]">
        Đang kết nối phòng đấu #{normalizedCode}...
      </div>
    );
  }

  const turn = room.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const canMoveNow = room.status === 'active' && myColor !== 'spectator' && turn === myColor;
  const topIsBlack = orientation === 'w';
  const lastMove =
    movesVerbose.length > 0
      ? { from: movesVerbose[movesVerbose.length - 1].from, to: movesVerbose[movesVerbose.length - 1].to }
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--cv-ink)] flex items-center gap-2.5">
            <span>Phòng PvP #{room.code}</span>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)]">
              {room.variant === 'chess960' ? `Chess960 #${room.chess960Id ?? 0}` : 'Tiêu chuẩn'} • {room.timeControl}
            </span>
          </h1>
          <p className="text-xs text-[var(--cv-ink-muted)] mt-0.5">
            {myColor === 'spectator' ? (
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" /> Đang xem ở chế độ Khán giả
              </span>
            ) : (
              `Bạn cầm ${myColor === 'w' ? 'Quân Trắng' : 'Quân Đen'} • ${canMoveNow ? 'Đến lượt bạn đi!' : 'Đang chờ đối thủ...'}`
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleZen}
            className={`px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              zen ? 'cv-btn-primary' : 'cv-btn-secondary'
            }`}
          >
            <Focus className="w-4 h-4" />
            <span>Zen</span>
          </button>
          <button
            type="button"
            onClick={() => void copyInviteLink()}
            className="cv-btn-primary px-4 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            <span>Sao chép link mời</span>
          </button>
          <Link href="/rooms" className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            <span>Sảnh phòng</span>
          </Link>
        </div>
      </div>

      {/* Join as Black Banner if waiting and not creator */}
      {room.status === 'waiting' && myColor === 'spectator' && (
        <form onSubmit={handleJoinAsBlack} className="cv-panel rounded-2xl p-4 flex flex-wrap items-center gap-3 border-[var(--cv-emerald)]">
          <Users className="w-5 h-5 text-[var(--cv-emerald)] shrink-0" />
          <div className="text-sm flex-1 min-w-[180px]">
            <strong>{room.whiteName}</strong> đang chờ đối thủ vào cầm Quân Đen!
          </div>
          <input
            type="text"
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="Tên của bạn..."
            className="cv-panel-subtle h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)]"
          />
          <button
            type="submit"
            disabled={joining}
            className="cv-btn-primary px-4 h-10 rounded-xl text-xs cursor-pointer"
          >
            {joining ? 'Đang vào...' : 'Tham gia ngay (Cầm Đen)'}
          </button>
        </form>
      )}

      <div className="grid lg:grid-cols-[minmax(0,560px)_1fr] gap-6 items-start">
        <div className="space-y-3">
          {/* Top player */}
          <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-sm">
              {topIsBlack ? room.blackName || 'Đang chờ Quân Đen...' : room.whiteName}
            </span>
            {room.initialMs > 0 && (
              <span className="font-mono text-base font-bold tabular-nums px-3 py-1 rounded-lg bg-[var(--cv-surface-2)]">
                {formatMs(topIsBlack ? room.blackMs : room.whiteMs)}
              </span>
            )}
          </div>

          <ChessBoard
            fen={room.fen}
            orientation={orientation}
            interactive={canMoveNow}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={lastMove}
            premoveEnabled={room.status === 'active' && myColor !== 'spectator'}
            premoveColor={myColor === 'spectator' ? undefined : myColor}
            queuedPremove={queuedPremove}
            onQueuePremove={setQueuedPremove}
            onMove={(f, t, p) => {
              void handleMove(f, t, p);
            }}
          />

          {/* Bottom player */}
          <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between">
            <span className="font-semibold text-sm">
              {topIsBlack ? room.whiteName : room.blackName || 'Đang chờ Quân Đen...'}
            </span>
            {room.initialMs > 0 && (
              <span className="font-mono text-base font-bold tabular-nums px-3 py-1 rounded-lg bg-[var(--cv-surface-2)]">
                {formatMs(topIsBlack ? room.whiteMs : room.blackMs)}
              </span>
            )}
          </div>

          {room.status === 'finished' && (
            <div className="cv-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border-[var(--cv-gold)]">
              <div>
                <div className="font-bold text-base text-[var(--cv-gold)]">Kết quả: {room.result}</div>
                <div className="text-sm text-[var(--cv-ink)]">{room.reasonVi}</div>
              </div>
              <Link
                href={`/analysis?pgn=${encodeURIComponent(room.pgn || '')}&fen=${encodeURIComponent(room.fen)}`}
                className="cv-btn-primary px-4 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
              >
                <Cpu className="w-4 h-4" />
                <span>Phân tích Stockfish</span>
              </Link>
            </div>
          )}
        </div>

        <div className="cv-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FlipVertical2 className="w-4 h-4" />
              <span>Xoay bàn</span>
            </button>
            {myColor !== 'spectator' && room.status === 'active' && (
              <>
                <button
                  type="button"
                  onClick={() => void sendRoomAction('draw')}
                  className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Handshake className="w-4 h-4" />
                  <span>Hòa cờ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResignConfirm(true)}
                  className="cv-btn-secondary px-3.5 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 text-[var(--cv-danger)] cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>Đầu hàng</span>
                </button>
              </>
            )}
          </div>

          <div className="border-t border-[var(--cv-border)] pt-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)] mb-2">
              Biên bản nước đi ({movesVerbose.length})
            </h2>
            <MoveList
              moves={movesVerbose.map((m, i) => ({ san: m.san, ply: i + 1 }))}
              currentPly={movesVerbose.length}
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resignConfirm}
        title="Xác nhận đầu hàng?"
        description="Ván đấu PvP online này sẽ kết thúc ngay và ghi nhận chiến thắng cho đối thủ."
        confirmLabel="Đầu hàng"
        destructive
        onCancel={() => setResignConfirm(false)}
        onConfirm={() => {
          setResignConfirm(false);
          void sendRoomAction('resign');
        }}
      />
    </div>
  );
}
