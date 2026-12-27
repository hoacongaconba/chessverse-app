'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PieceSymbol, Square } from 'chess.js';
import {
  BOARD_THEMES,
  arrowSvgLine,
  coordsToSquare,
  parseBoardPosition,
  type BoardThemeKey,
} from './board-geometry';
import { PieceSvg } from './PieceSvg';
import { PromotionModal } from './PromotionModal';
import { getLegalTargets, isPromotionMove, isPseudoLegalPremove } from '@/lib/chess/rules';
import { MOVE_QUALITY_META, type MoveQuality } from '@/lib/chess/classifier';

export interface PremoveSpec {
  from: Square;
  to: Square;
  promotion?: Exclude<PieceSymbol, 'p' | 'k'>;
}

export interface BoardArrow {
  from: Square;
  to: Square;
  color?: string;
}

interface ChessBoardProps {
  fen: string;
  orientation?: 'w' | 'b';
  interactive?: boolean;
  disabled?: boolean;
  theme?: BoardThemeKey;
  showCoordinates?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  moveBadge?: { square: Square; quality: MoveQuality } | null;
  arrows?: BoardArrow[];
  hintSquares?: Square[];
  premoveEnabled?: boolean;
  premoveColor?: 'w' | 'b';
  queuedPremove?: PremoveSpec | null;
  onQueuePremove?: (move: PremoveSpec | null) => void;
  heatmap?: Record<string, { white: number; black: number }> | null;
  hangingSquares?: Square[];
  pieceVisibility?: 'normal' | 'ghost' | 'hidden';
  squareHighlights?: Partial<Record<Square, 'correct' | 'missing' | 'extra'>>;
  onMove?: (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => boolean | void;
  onSquareClick?: (square: Square) => void;
  className?: string;
}

export function ChessBoard({
  fen,
  orientation = 'w',
  interactive = true,
  disabled = false,
  theme = 'emerald',
  showCoordinates = true,
  lastMove = null,
  moveBadge = null,
  arrows = [],
  hintSquares = [],
  premoveEnabled = false,
  premoveColor,
  queuedPremove = null,
  onQueuePremove,
  heatmap = null,
  hangingSquares = [],
  pieceVisibility = 'normal',
  squareHighlights,
  onMove,
  onSquareClick,
  className = '',
}: ChessBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([]);
  const [rightDragStart, setRightDragStart] = useState<Square | null>(null);

  // Separate pointer drag from click-to-move (only activates drag after >5px movement)
  const pointerCandidateRef = useRef<{
    from: Square;
    piece: { type: PieceSymbol; color: 'w' | 'b' };
    startX: number;
    startY: number;
    pointerId: number;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const [dragState, setDragState] = useState<{
    from: Square;
    piece: { type: PieceSymbol; color: 'w' | 'b' };
    x: number;
    y: number;
  } | null>(null);

  // Reset stale selection/promotion when position or interactivity changes
  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setDragState(null);
    pointerCandidateRef.current = null;
  }, [fen, interactive, disabled]);

  const palette = BOARD_THEMES[theme] ?? BOARD_THEMES.emerald;

  const { chess, boardMatrix, checkKingSquare } = useMemo(() => parseBoardPosition(fen), [fen]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !interactive || disabled || !chess) return new Set<Square>();
    return new Set(getLegalTargets(fen, selectedSquare));
  }, [fen, selectedSquare, interactive, disabled, chess]);

  const attemptMove = (from: Square, to: Square) => {
    if (!interactive || disabled || !onMove || !chess) return false;
    if (isPromotionMove(fen, from, to)) {
      setPendingPromotion({ from, to });
      return true;
    }
    const ok = onMove(from, to);
    setSelectedSquare(null);
    setUserArrows([]);
    return Boolean(ok);
  };

  const getSquareFromClientPoint = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const col = Math.min(7, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * 8)));
    return coordsToSquare(row, col, orientation);
  };

  const canPremoveNow = Boolean(
    premoveEnabled &&
      premoveColor &&
      onQueuePremove &&
      chess &&
      chess.turn() !== premoveColor,
  );

  const handleSquareClick = (sq: Square) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    setUserArrows([]);
    if (onSquareClick) {
      onSquareClick(sq);
    }

    // Premove click flow while waiting for opponent / Bot turn
    if (canPremoveNow && chess && premoveColor && onQueuePremove) {
      if (selectedSquare) {
        if (selectedSquare === sq) {
          setSelectedSquare(null);
          onQueuePremove(null);
          return;
        }
        const srcPiece = chess.get(selectedSquare);
        if (srcPiece && srcPiece.color === premoveColor && isPseudoLegalPremove(srcPiece.type, premoveColor, selectedSquare, sq)) {
          const isPawnPromo = srcPiece.type === 'p' && (sq[1] === '8' || sq[1] === '1');
          onQueuePremove({
            from: selectedSquare,
            to: sq,
            promotion: isPawnPromo ? 'q' : undefined,
          });
          setSelectedSquare(null);
          return;
        }
      }
      const clicked = chess.get(sq);
      if (clicked && clicked.color === premoveColor) {
        setSelectedSquare(sq);
      } else {
        setSelectedSquare(null);
        onQueuePremove(null);
      }
      return;
    }

    if (!interactive || disabled || !chess) return;

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (legalTargets.has(sq)) {
        attemptMove(selectedSquare, sq);
        return;
      }
    }

    const piece = chess.get(sq);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const handlePointerDown = (e: React.PointerEvent, sq: Square) => {
    if (e.button === 2) {
      if (queuedPremove && onQueuePremove) {
        onQueuePremove(null);
      }
      setRightDragStart(sq);
      return;
    }
    if (e.button !== 0 || !chess) return;

    const piece = chess.get(sq);
    if (canPremoveNow && premoveColor && piece && piece.color === premoveColor) {
      pointerCandidateRef.current = {
        from: sq,
        piece: { type: piece.type, color: piece.color },
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
      };
      return;
    }

    if (!interactive || disabled || !onMove) return;

    if (piece && piece.color === chess.turn()) {
      pointerCandidateRef.current = {
        from: sq,
        piece: { type: piece.type, color: piece.color },
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const candidate = pointerCandidateRef.current;
    if (!candidate && !dragState) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (!dragState && candidate) {
      const dist = Math.hypot(e.clientX - candidate.startX, e.clientY - candidate.startY);
      if (dist < 6) return;
      try {
        boardRef.current?.setPointerCapture(candidate.pointerId);
      } catch {
        // ignore if unsupported
      }
      setSelectedSquare(candidate.from);
      setDragState({
        from: candidate.from,
        piece: candidate.piece,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      return;
    }

    setDragState((prev) =>
      prev ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top } : null,
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.button === 2 && rightDragStart) {
      const target = getSquareFromClientPoint(e.clientX, e.clientY);
      if (target && target !== rightDragStart) {
        setUserArrows((prev) => {
          const exists = prev.some((a) => a.from === rightDragStart && a.to === target);
          if (exists) {
            return prev.filter((a) => !(a.from === rightDragStart && a.to === target));
          }
          return [...prev, { from: rightDragStart, to: target, color: 'rgba(234, 179, 8, 0.85)' }];
        });
      }
      setRightDragStart(null);
      return;
    }

    const candidate = pointerCandidateRef.current;
    pointerCandidateRef.current = null;
    if (candidate) {
      try {
        if (boardRef.current?.hasPointerCapture(candidate.pointerId)) {
          boardRef.current.releasePointerCapture(candidate.pointerId);
        }
      } catch {
        // ignore
      }
    }

    if (!dragState) return;
    suppressNextClickRef.current = true;
    const dropSquare = getSquareFromClientPoint(e.clientX, e.clientY);
    const fromSq = dragState.from;
    setDragState(null);

    if (dropSquare && dropSquare !== fromSq) {
      if (canPremoveNow && premoveColor && onQueuePremove) {
        if (isPseudoLegalPremove(dragState.piece.type, premoveColor, fromSq, dropSquare)) {
          const isPawnPromo = dragState.piece.type === 'p' && (dropSquare[1] === '8' || dropSquare[1] === '1');
          onQueuePremove({
            from: fromSq,
            to: dropSquare,
            promotion: isPawnPromo ? 'q' : undefined,
          });
        }
        setSelectedSquare(null);
      } else {
        const targets = getLegalTargets(fen, fromSq);
        if (targets.includes(dropSquare)) {
          attemptMove(fromSq, dropSquare);
        }
      }
    }
  };

  const combinedArrows = [...arrows, ...userArrows];
  const hintSet = new Set(hintSquares);
  const hangingSet = new Set(hangingSquares);

  return (
    <div
      ref={boardRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerCandidateRef.current = null;
        setDragState(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative aspect-square w-full select-none touch-none rounded-xl overflow-hidden border border-[var(--cv-border-strong)] shadow-[var(--cv-shadow)] ${className}`}
      role="region"
      aria-label="Bàn cờ vua tương tác"
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {Array.from({ length: 64 }, (_, idx) => {
          const row = Math.floor(idx / 8);
          const col = idx % 8;
          const sq = coordsToSquare(row, col, orientation);
          const matrixRow = orientation === 'w' ? row : 7 - row;
          const matrixCol = orientation === 'w' ? col : 7 - col;
          const piece = boardMatrix[matrixRow]?.[matrixCol] ?? null;

          const isLight = (matrixRow + matrixCol) % 2 === 0;
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isPremoveSq = queuedPremove && (queuedPremove.from === sq || queuedPremove.to === sq);
          const isSelected = selectedSquare === sq;
          const isLegalTarget = legalTargets.has(sq);
          const isHint = hintSet.has(sq);
          const isHanging = hangingSet.has(sq);
          const isCheckedKing = checkKingSquare === sq;
          const isDraggingSource = dragState?.from === sq;
          const heat = heatmap?.[sq];
          const gradeHighlight = squareHighlights?.[sq];

          let bg = isLight ? palette.light : palette.dark;
          if (isLast) bg = isLight ? palette.lastMoveLight : palette.lastMoveDark;

          return (
            <button
              key={sq}
              type="button"
              data-square={sq}
              onClick={() => handleSquareClick(sq)}
              onPointerDown={(e) => handlePointerDown(e, sq)}
              style={{ backgroundColor: bg }}
              className="relative w-full h-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--cv-gold)] cursor-pointer"
              aria-label={`Ô ${sq}${piece ? ` có quân ${piece.color === 'w' ? 'trắng' : 'đen'} ${piece.type}` : ''}`}
            >
              {isSelected && (
                <span
                  className="absolute inset-0 pointer-events-none"
                  style={{ backgroundColor: palette.selected }}
                />
              )}

              {isPremoveSq && (
                <span
                  className="absolute inset-0 pointer-events-none"
                  style={{ backgroundColor: 'rgba(239, 68, 68, 0.38)' }}
                />
              )}

              {heat && (heat.white > 0 || heat.black > 0) && (
                <span
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor:
                      heat.white > heat.black
                        ? `rgba(16, 185, 129, ${Math.min(0.42, 0.14 + (heat.white - heat.black) * 0.1)})`
                        : heat.black > heat.white
                          ? `rgba(239, 68, 68, ${Math.min(0.42, 0.14 + (heat.black - heat.white) * 0.1)})`
                          : 'rgba(234, 179, 8, 0.26)',
                  }}
                />
              )}

              {gradeHighlight && (
                <span
                  className="absolute inset-0.5 rounded-sm border-[3px] pointer-events-none z-20"
                  style={{
                    borderColor:
                      gradeHighlight === 'correct'
                        ? '#10b981'
                        : gradeHighlight === 'missing'
                          ? '#f59e0b'
                          : '#ef4444',
                  }}
                />
              )}

              {isHanging && (
                <span className="absolute inset-1 rounded-full border-[3px] border-dashed border-red-500/90 pointer-events-none z-20" />
              )}

              {isHint && (
                <span className="absolute inset-1 rounded-md border-[3px] border-sky-400 pointer-events-none" />
              )}

              {isCheckedKing && (
                <span
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0.4) 55%, transparent 78%)',
                  }}
                />
              )}

              {isLegalTarget && !piece && (
                <span className="w-[30%] h-[30%] rounded-full bg-black/22 pointer-events-none z-10" />
              )}
              {isLegalTarget && piece && (
                <span className="absolute inset-[6%] rounded-full border-[4px] border-black/28 pointer-events-none z-10" />
              )}

              {piece && !isDraggingSource && pieceVisibility !== 'hidden' && (
                <div
                  className={`w-[86%] h-[86%] z-10 transition-transform duration-100 ${
                    pieceVisibility === 'ghost' ? 'opacity-20' : ''
                  }`}
                >
                  <PieceSvg type={piece.type} color={piece.color} />
                </div>
              )}

              {moveBadge && moveBadge.square === sq && (
                <span
                  className="absolute -top-1 -right-1 z-20 min-w-[22px] h-[22px] sm:min-w-[26px] sm:h-[26px] px-1 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-extrabold leading-none shadow-md ring-2 ring-black/35 pointer-events-none select-none"
                  style={{
                    backgroundColor: MOVE_QUALITY_META[moveBadge.quality].badgeBg,
                    color: MOVE_QUALITY_META[moveBadge.quality].badgeText,
                  }}
                  title={`${MOVE_QUALITY_META[moveBadge.quality].labelVi} (${MOVE_QUALITY_META[moveBadge.quality].symbol})`}
                >
                  {MOVE_QUALITY_META[moveBadge.quality].symbol}
                </span>
              )}

              {showCoordinates && col === 0 && (
                <span
                  className="absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-mono font-bold leading-none pointer-events-none"
                  style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                >
                  {sq[1]}
                </span>
              )}
              {showCoordinates && row === 7 && (
                <span
                  className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-mono font-bold leading-none pointer-events-none"
                  style={{ color: isLight ? palette.coordLight : palette.coordDark }}
                >
                  {sq[0]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {combinedArrows.length > 0 && (
        <svg
          viewBox="0 0 800 800"
          className="absolute inset-0 w-full h-full pointer-events-none z-20"
          aria-hidden="true"
        >
          <defs>
            <marker id="cv-arrow-emerald" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(16, 185, 129, 0.88)" />
            </marker>
            <marker id="cv-arrow-gold" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(234, 179, 8, 0.88)" />
            </marker>
            <marker id="cv-arrow-danger" markerWidth="4" markerHeight="4" refX="2.4" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(239, 68, 68, 0.9)" />
            </marker>
          </defs>
          {combinedArrows.map((arrow, i) => {
            const { x1, y1, x2, y2 } = arrowSvgLine(arrow.from, arrow.to, orientation);
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            const shorten = 22;
            const tx = x2 - (dx / len) * shorten;
            const ty = y2 - (dy / len) * shorten;
            const markerId = arrow.color?.includes('239')
              ? 'url(#cv-arrow-danger)'
              : arrow.color?.includes('234')
                ? 'url(#cv-arrow-gold)'
                : 'url(#cv-arrow-emerald)';

            return (
              <line
                key={`${arrow.from}-${arrow.to}-${i}`}
                x1={x1}
                y1={y1}
                x2={tx}
                y2={ty}
                stroke={arrow.color ?? 'rgba(16, 185, 129, 0.85)'}
                strokeWidth="16"
                strokeLinecap="round"
                markerEnd={markerId}
              />
            );
          })}
        </svg>
      )}

      {dragState && (
        <div
          className="absolute pointer-events-none z-30 w-[12.5%] h-[12.5%]"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -50%) scale(1.12)',
          }}
        >
          <PieceSvg type={dragState.piece.type} color={dragState.piece.color} />
        </div>
      )}

      {pendingPromotion && chess && (
        <PromotionModal
          color={chess.turn()}
          onSelect={(piece) => {
            onMove?.(pendingPromotion.from, pendingPromotion.to, piece);
            setPendingPromotion(null);
            setSelectedSquare(null);
          }}
          onCancel={() => {
            setPendingPromotion(null);
            setSelectedSquare(null);
          }}
        />
      )}
    </div>
  );
}
