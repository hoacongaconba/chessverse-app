'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChessEngineController } from '@/lib/engine/stockfish-controller';
import type { BotProfile, EngineEval } from '@/lib/engine/types';

export function useChessEngine() {
  const controllerRef = useRef<ChessEngineController | null>(null);
  const [engineReady, setEngineReady] = useState(false);

  useEffect(() => {
    const controller = new ChessEngineController();
    controllerRef.current = controller;
    void controller.init().then((ok) => setEngineReady(ok));

    return () => {
      controller.terminate();
      controllerRef.current = null;
    };
  }, []);

  const getBotMove = useCallback(async (fen: string, bot: BotProfile): Promise<EngineEval> => {
    if (!controllerRef.current) {
      controllerRef.current = new ChessEngineController();
    }
    return controllerRef.current.getBotMove(fen, bot);
  }, []);

  const analyze = useCallback(
    async (
      fen: string,
      options?: { depth?: number; multipv?: number; onUpdate?: (lines: EngineEval[]) => void },
    ): Promise<EngineEval[]> => {
      if (!controllerRef.current) {
        controllerRef.current = new ChessEngineController();
      }
      return controllerRef.current.analyze(fen, options);
    },
    [],
  );

  const stop = useCallback(() => {
    controllerRef.current?.stop();
  }, []);

  return { engineReady, getBotMove, analyze, stop };
}
