'use client';

import { createContext, useContext, useState } from 'react';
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

export function BoardContextProvider({ children }: { children: React.ReactNode }) {
  const [boardState, setRawState] = useState<ActiveBoardContextState>(initialState);

  const setBoardState = (next: Partial<ActiveBoardContextState>) => {
    setRawState((prev) => ({ ...prev, ...next }));
  };

  return (
    <BoardContext.Provider value={{ boardState, setBoardState }}>
      {children}
    </BoardContext.Provider>
  );
}

export function useBoardContext() {
  return useContext(BoardContext);
}
