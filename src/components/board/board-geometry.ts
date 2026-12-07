import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export type BoardThemeKey = 'emerald' | 'obsidian' | 'walnut' | 'arctic';

export interface BoardThemePalette {
  nameVi: string;
  light: string;
  dark: string;
  lastMoveLight: string;
  lastMoveDark: string;
  selected: string;
  coordLight: string;
  coordDark: string;
}

export const BOARD_THEMES: Record<BoardThemeKey, BoardThemePalette> = {
  emerald: {
    nameVi: 'Lục Bảo Giải Đấu',
    light: '#EAEEDB',
    dark: '#4E7B63',
    lastMoveLight: '#DFE080',
    lastMoveDark: '#9CB347',
    selected: 'rgba(234, 179, 8, 0.52)',
    coordLight: '#4E7B63',
    coordDark: '#EAEEDB',
  },
  obsidian: {
    nameVi: 'Đá Obsidian',
    light: '#D2D8DC',
    dark: '#3B4A54',
    lastMoveLight: '#9AC6B2',
    lastMoveDark: '#4D8E71',
    selected: 'rgba(16, 185, 129, 0.5)',
    coordLight: '#3B4A54',
    coordDark: '#D2D8DC',
  },
  walnut: {
    nameVi: 'Gỗ Óc Chó Cổ Điển',
    light: '#F0D9B5',
    dark: '#A6754B',
    lastMoveLight: '#F3DF7F',
    lastMoveDark: '#C8A344',
    selected: 'rgba(234, 179, 8, 0.52)',
    coordLight: '#A6754B',
    coordDark: '#F0D9B5',
  },
  arctic: {
    nameVi: 'Băng Xanh Bắc Cực',
    light: '#E8F0F6',
    dark: '#5E83A1',
    lastMoveLight: '#D5E599',
    lastMoveDark: '#7FA982',
    selected: 'rgba(234, 179, 8, 0.5)',
    coordLight: '#5E83A1',
    coordDark: '#E8F0F6',
  },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function squareToCoords(square: Square, orientation: 'w' | 'b'): { row: number; col: number } {
  const fileIdx = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(square[1] as (typeof RANKS)[number]);
  if (orientation === 'w') {
    return { row: rankIdx, col: fileIdx };
  }
  return { row: 7 - rankIdx, col: 7 - fileIdx };
}

export function coordsToSquare(row: number, col: number, orientation: 'w' | 'b'): Square {
  const f = orientation === 'w' ? col : 7 - col;
  const r = orientation === 'w' ? row : 7 - row;
  return `${FILES[f]}${RANKS[r]}` as Square;
}

export function arrowSvgLine(
  from: Square,
  to: Square,
  orientation: 'w' | 'b',
): { x1: number; y1: number; x2: number; y2: number } {
  const a = squareToCoords(from, orientation);
  const b = squareToCoords(to, orientation);
  return {
    x1: a.col * 100 + 50,
    y1: a.row * 100 + 50,
    x2: b.col * 100 + 50,
    y2: b.row * 100 + 50,
  };
}

export interface ParsedBoardPosition {
  chess: Chess | null;
  boardMatrix: Array<Array<{ square: Square; type: PieceSymbol; color: Color } | null>>;
  checkKingSquare: Square | null;
}

export function parseBoardPosition(fen: string): ParsedBoardPosition {
  const placement = fen.trim().split(' ')[0];
  // Support pure empty board (e.g. Coordinate Trainer) without failing missing-king validation
  if (placement === '8/8/8/8/8/8/8/8') {
    return {
      chess: null,
      boardMatrix: Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null)),
      checkKingSquare: null,
    };
  }
  try {
    const c = new Chess(fen);
    let kingSq: Square | null = null;
    if (c.inCheck()) {
      const turn = c.turn();
      const b = c.board();
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          const p = b[r][col];
          if (p && p.type === 'k' && p.color === turn) {
            kingSq = p.square;
          }
        }
      }
    }
    return { chess: c, boardMatrix: c.board(), checkKingSquare: kingSq };
  } catch {
    const fallback = new Chess();
    return { chess: fallback, boardMatrix: fallback.board(), checkKingSquare: null };
  }
}
