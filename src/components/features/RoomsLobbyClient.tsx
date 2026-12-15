'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Users, Plus, ArrowRight, RefreshCw, Shuffle, Radio } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';

interface PublicRoomSummary {
  code: string;
  variant: string;
  chess960Id: number | null;
  timeControl: string;
  whiteName: string;
  blackName: string | null;
  status: string;
  updatedAt: string;
}

export function RoomsLobbyClient() {
  const router = useRouter();
  const { user } = useAuth();
  const { pushToast } = useToast();

  const [playerName, setPlayerName] = useState('');
  const [variant, setVariant] = useState<'standard' | 'chess960'>('standard');
  const [timeControl, setTimeControl] = useState<'1+0' | '3+2' | '5+0' | '10+0' | '15+10' | 'unlimited'>('10+0');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  useEffect(() => {
    if (user?.name && !playerName) {
      setPlayerName(user.name);
    }
  }, [user?.name, playerName]);

  const loadRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomSummary[] };
        setRooms(data.rooms ?? []);
      }
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    void loadRooms();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = playerName.trim() || user?.name || 'Kỳ thủ Trắng';
    setCreating(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name, variant, timeControl }),
      });
      const data = (await res.json()) as {
        room?: PublicRoomSummary;
        playerToken?: string;
        color?: string;
        error?: string;
      };
      if (!res.ok || !data.room || !data.playerToken) {
        pushToast(data.error || 'Không thể tạo phòng.', 'error');
        return;
      }
      try {
        window.sessionStorage.setItem(
          `cv_room_${data.room.code}`,
          JSON.stringify({ token: data.playerToken, color: data.color, name }),
        );
      } catch {
        // ignore
      }
      pushToast(`Đã tạo phòng ${data.room.code}! Gửi link cho bạn bè để vào đấu ngay.`, 'success');
      router.push(`/rooms/${data.room.code}`);
    } finally {
      setCreating(false);
    }
  };

  const handleJumpToRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    router.push(`/rooms/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Phòng Đấu PvP Online
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Tạo phòng đấu mã 6 ký tự, chia sẻ link 1 chạm cho bạn bè (hỗ trợ cả Cờ Tiêu chuẩn, Cờ 960 và chế độ Khán giả).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRooms()}
          className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loadingRooms ? 'animate-spin' : ''}`} />
          <span>Làm mới danh sách</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Create Room Form */}
        <form onSubmit={handleCreate} className="cv-panel rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--cv-ink)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span>Tạo phòng mới</span>
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="room-player-name" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
              Tên hiển thị của bạn (Quân Trắng)
            </label>
            <input
              id="room-player-name"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Ví dụ: Trọng Hòa"
              className="cv-panel-subtle w-full h-11 px-3.5 rounded-xl text-sm text-[var(--cv-ink)]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="room-variant" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
                Biến thể cờ
              </label>
              <select
                id="room-variant"
                value={variant}
                onChange={(e) => setVariant(e.target.value as 'standard' | 'chess960')}
                className="cv-panel-subtle w-full h-11 px-3 rounded-xl text-sm text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="standard">Cờ Vua Tiêu chuẩn</option>
                <option value="chess960">Cờ 960 (Fischer Random)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="room-tc" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
                Thời gian ván đấu
              </label>
              <select
                id="room-tc"
                value={timeControl}
                onChange={(e) => setTimeControl(e.target.value as typeof timeControl)}
                className="cv-panel-subtle w-full h-11 px-3 rounded-xl text-sm text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="1+0">Bullet 1+0</option>
                <option value="3+2">Blitz 3+2</option>
                <option value="5+0">Blitz 5+0</option>
                <option value="10+0">Rapid 10+0</option>
                <option value="15+10">Rapid 15+10</option>
                <option value="unlimited">Không giới hạn</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="cv-btn-primary w-full min-h-[46px] rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Users className="w-4 h-4" />
            <span>{creating ? 'Đang tạo phòng...' : 'Tạo phòng & Lấy link mời'}</span>
          </button>
        </form>

        {/* Join by Code */}
        <div className="cv-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
          <form onSubmit={handleJumpToRoom} className="space-y-4">
            <h2 className="text-base font-bold text-[var(--cv-ink)] flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-[var(--cv-gold)]" />
              <span>Vào phòng bằng mã mời</span>
            </h2>
            <p className="text-xs text-[var(--cv-ink-muted)]">
              Nhập mã phòng 6 ký tự bạn bè gửi (hoặc mở thẳng đường dẫn mời). Nếu phòng đã đủ 2 người, bạn vẫn vào xem trực tiếp như Khán giả.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="VD: K8M4QX"
                maxLength={8}
                className="cv-panel-subtle flex-1 h-11 px-3.5 rounded-xl font-mono text-sm uppercase tracking-wider text-[var(--cv-ink)]"
              />
              <button
                type="submit"
                className="cv-btn-primary px-5 h-11 rounded-xl text-sm cursor-pointer"
              >
                Vào phòng
              </button>
            </div>
          </form>

          <div className="cv-panel-subtle rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[var(--cv-ink)] flex items-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5 text-[var(--cv-emerald)]" />
                <span>Muốn thử Cờ 960 với Bot trước?</span>
              </div>
              <p className="text-[11px] text-[var(--cv-ink-muted)] mt-0.5">
                Khám phá 960 thế cờ khởi đầu chuẩn FIDE Scharnagl.
              </p>
            </div>
            <Link
              href="/chess960"
              className="cv-btn-secondary px-3 py-2 rounded-lg text-xs shrink-0"
            >
              Mở Cờ 960 →
            </Link>
          </div>
        </div>
      </div>

      {/* Live Public Lobby */}
      <div className="cv-panel rounded-2xl p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--cv-ink)] flex items-center gap-2">
          <Radio className="w-4 h-4 text-[var(--cv-emerald)]" />
          <span>Phòng đang mở &amp; Trận đang đấu ({rooms.length})</span>
        </h2>

        {rooms.length === 0 ? (
          <p className="text-sm text-[var(--cv-ink-muted)] py-6 text-center">
            Chưa có phòng nào đang mở. Hãy bấm &ldquo;Tạo phòng &amp; Lấy link mời&rdquo; ở trên để mở bàn đầu tiên!
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rooms.map((r) => (
              <Link
                key={r.code}
                href={`/rooms/${r.code}`}
                className="cv-panel-subtle rounded-xl p-4 hover:border-[var(--cv-emerald)] transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sm text-[var(--cv-gold)]">#{r.code}</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      r.status === 'waiting'
                        ? 'bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)]'
                        : 'bg-[var(--cv-gold-soft)] text-[var(--cv-gold)]'
                    }`}
                  >
                    {r.status === 'waiting' ? 'Đang chờ đối thủ' : 'Đang đấu'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[var(--cv-ink)] truncate">
                  {r.whiteName} vs {r.blackName || 'Đang chờ...'}
                </div>
                <div className="text-xs text-[var(--cv-ink-muted)] font-mono">
                  {r.variant === 'chess960' ? `Chess960 #${r.chess960Id ?? 0}` : 'Tiêu chuẩn'} • {r.timeControl}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
