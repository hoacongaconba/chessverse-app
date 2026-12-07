'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_POSITION } from 'chess.js';

export interface ActiveBoardContextState {
  fen: string;
  movesSan: string[];
  lastEvalCp: number | null;
  bestMoveUci: string | null;
  pageLabel: string;
}

interface BoardContextValue {
  boardState: ActiveBoardContextState;
  setBoardState: (next: Partial<ActiveBoardContextState>) => void;
}

const initialState: ActiveBoardContextState = {
  fen: DEFAULT_POSITION,
  movesSan: [],
  lastEvalCp: null,
  bestMoveUci: null,
  pageLabel: 'Trang chủ',
};

const BoardContext = createContext<BoardContextValue>({
  boardState: initialState,
  setBoardState: () => {},
});

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function BoardContextProvider({ children }: { children: React.ReactNode }) {
  const [boardState, setRawState] = useState<ActiveBoardContextState>(initialState);

  const setBoardState = useCallback((next: Partial<ActiveBoardContextState>) => {
    setRawState((prev) => {
      const merged: ActiveBoardContextState = { ...prev, ...next };
      if (
        merged.fen === prev.fen &&
        merged.lastEvalCp === prev.lastEvalCp &&
        merged.bestMoveUci === prev.bestMoveUci &&
        merged.pageLabel === prev.pageLabel &&
        arraysEqual(merged.movesSan, prev.movesSan)
      ) {
        return prev;
      }
      return merged;
    });
  }, []);

  const value = useMemo(() => ({ boardState, setBoardState }), [boardState, setBoardState]);

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoardContext() {
  return useContext(BoardContext);
}
