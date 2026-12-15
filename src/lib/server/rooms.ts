export function serializePublicRoom(room: {
  id: string;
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
  lastMoveAt: Date | null;
  status: string;
  result: string;
  reasonVi: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  let whiteMs = room.whiteMs;
  let blackMs = room.blackMs;

  if (room.status === 'active' && room.initialMs > 0 && room.lastMoveAt) {
    const elapsed = Math.max(0, Date.now() - room.lastMoveAt.getTime());
    const turn = room.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    if (turn === 'w') whiteMs = Math.max(0, whiteMs - elapsed);
    else blackMs = Math.max(0, blackMs - elapsed);
  }

  return {
    id: room.id,
    code: room.code,
    variant: room.variant,
    chess960Id: room.chess960Id,
    startFen: room.startFen,
    fen: room.fen,
    pgn: room.pgn,
    timeControl: room.timeControl,
    initialMs: room.initialMs,
    incMs: room.incMs,
    whiteName: room.whiteName,
    blackName: room.blackName,
    whiteMs,
    blackMs,
    status: room.status,
    result: room.result,
    reasonVi: room.reasonVi,
    version: room.version,
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
  };
}
