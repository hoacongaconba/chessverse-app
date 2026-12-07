import { findBestMoveFallback } from './minimax';
import type { BotProfile, EngineEval } from './types';

export function parseUciInfoLine(line: string, turn: 'w' | 'b'): EngineEval | null {
  if (!line.startsWith('info ') || !line.includes(' pv ')) return null;

  const depthMatch = line.match(/\bdepth (\d+)/);
  const multipvMatch = line.match(/\bmultipv (\d+)/);
  const cpMatch = line.match(/\bscore cp (-?\d+)/);
  const mateMatch = line.match(/\bscore mate (-?\d+)/);
  const pvMatch = line.match(/\bpv ([a-h1-8qrbn ]+)$/);

  if (!pvMatch || (!cpMatch && !mateMatch)) return null;

  const pv = pvMatch[1].trim().split(/\s+/).filter(Boolean);
  if (pv.length === 0) return null;

  const sign = turn === 'w' ? 1 : -1;
  const mate = mateMatch ? Number(mateMatch[1]) * sign : null;
  const rawCp = cpMatch ? Number(cpMatch[1]) * sign : mate !== null ? (mate > 0 ? 10000 : -10000) : 0;

  return {
    depth: depthMatch ? Number(depthMatch[1]) : 1,
    scoreCp: rawCp,
    mate,
    bestMove: pv[0],
    pv,
    multipv: multipvMatch ? Number(multipvMatch[1]) : 1,
    source: 'stockfish',
  };
}

export class ChessEngineController {
  private worker: Worker | null = null;
  private ready = false;
  private failed = false;
  private initPromise: Promise<boolean> | null = null;
  private searchSeq = 0;
  private currentListeners = new Set<(line: string) => void>();
  private activeTimer: ReturnType<typeof setTimeout> | null = null;

  private clearActiveTimer(): void {
    if (this.activeTimer !== null) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
  }

  async init(): Promise<boolean> {
    if (this.ready && this.worker) return true;
    if (this.failed) return false;
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.failed = true;
      return false;
    }
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const res = await fetch('/engine/manifest.json', { cache: 'force-cache' });
        if (!res.ok) throw new Error('Engine manifest unavailable');
        const manifest = (await res.json()) as { workerFile?: string };
        if (!manifest.workerFile) throw new Error('Invalid engine manifest');

        const worker = new Worker(manifest.workerFile);
        this.worker = worker;

        let resolveInit: ((ok: boolean) => void) | null = null;

        worker.onmessage = (event: MessageEvent<string>) => {
          const line = typeof event.data === 'string' ? event.data : String(event.data ?? '');
          for (const listener of this.currentListeners) {
            listener(line);
          }
        };

        worker.onerror = () => {
          this.failed = true;
          resolveInit?.(false);
          resolveInit = null;
          this.terminate();
        };

        const ok = await new Promise<boolean>((resolve) => {
          resolveInit = resolve;
          const timer = setTimeout(() => {
            this.currentListeners.delete(onLine);
            resolveInit = null;
            resolve(false);
          }, 4500);

          const onLine = (line: string) => {
            if (line.includes('uciok')) {
              worker.postMessage('isready');
            } else if (line.includes('readyok')) {
              clearTimeout(timer);
              this.currentListeners.delete(onLine);
              resolveInit = null;
              resolve(true);
            }
          };

          this.currentListeners.add(onLine);
          worker.postMessage('uci');
        });

        if (!ok) {
          this.failed = true;
          this.terminate();
          return false;
        }

        this.ready = true;
        return true;
      } catch {
        this.failed = true;
        this.terminate();
        return false;
      }
    })();

    return this.initPromise;
  }

  stop(): void {
    this.searchSeq++;
    this.clearActiveTimer();
    this.currentListeners.clear();
    if (this.worker && this.ready) {
      this.worker.postMessage('stop');
    }
  }

  terminate(): void {
    this.searchSeq++;
    this.clearActiveTimer();
    this.currentListeners.clear();
    if (this.worker) {
      try {
        this.worker.postMessage('quit');
      } catch {
        // ignore
      }
      this.worker.terminate();
      this.worker = null;
    }
    this.ready = false;
    this.initPromise = null;
  }

  async getBotMove(fen: string, bot: BotProfile): Promise<EngineEval> {
    const seq = ++this.searchSeq;
    this.clearActiveTimer();
    const turn = (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
    const hasStockfish = await this.init();

    if (seq !== this.searchSeq) {
      return findBestMoveFallback(fen, { depth: 1, skillLevel: bot.skillLevel });
    }

    if (!hasStockfish || !this.worker) {
      return findBestMoveFallback(fen, {
        depth: Math.min(3, Math.max(1, Math.round(bot.depth / 4))),
        skillLevel: bot.skillLevel,
      });
    }

    return new Promise<EngineEval>((resolve) => {
      let latestEval: EngineEval | null = null;
      let armed = false;

      const done = (value: EngineEval) => {
        this.clearActiveTimer();
        this.currentListeners.delete(onLine);
        resolve(value);
      };

      this.activeTimer = setTimeout(() => {
        done(latestEval ?? findBestMoveFallback(fen, { depth: 2, skillLevel: bot.skillLevel }));
      }, Math.max(2500, bot.moveTimeMs + 2000));

      const onLine = (line: string) => {
        if (seq !== this.searchSeq) {
          done(latestEval ?? findBestMoveFallback(fen, { depth: 1, skillLevel: bot.skillLevel }));
          return;
        }
        // Ignore stale bestmove output from prior stop() until engine signals readyok
        if (!armed) {
          if (line.includes('readyok')) {
            armed = true;
            this.worker?.postMessage(`go depth ${bot.depth} movetime ${bot.moveTimeMs}`);
          }
          return;
        }

        const parsed = parseUciInfoLine(line, turn);
        if (parsed) latestEval = parsed;

        if (line.startsWith('bestmove ')) {
          const bestMove = line.split(/\s+/)[1] ?? '';
          if (!bestMove || bestMove === '(none)') {
            done(findBestMoveFallback(fen, { depth: 2, skillLevel: bot.skillLevel }));
            return;
          }
          done({
            depth: latestEval?.depth ?? bot.depth,
            scoreCp: latestEval?.scoreCp ?? 0,
            mate: latestEval?.mate ?? null,
            bestMove,
            pv: latestEval?.pv ?? [bestMove],
            multipv: 1,
            source: 'stockfish',
          });
        }
      };

      this.currentListeners.clear();
      this.currentListeners.add(onLine);
      this.worker!.postMessage('stop');
      this.worker!.postMessage('setoption name MultiPV value 1');
      this.worker!.postMessage(`setoption name Skill Level value ${bot.skillLevel}`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage('isready');
    });
  }

  async analyze(
    fen: string,
    options: {
      depth?: number;
      multipv?: number;
      onUpdate?: (lines: EngineEval[]) => void;
    } = {},
  ): Promise<EngineEval[]> {
    const seq = ++this.searchSeq;
    this.clearActiveTimer();
    const depth = Math.max(6, Math.min(20, options.depth ?? 15));
    const multipv = Math.max(1, Math.min(3, options.multipv ?? 3));
    const turn = (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';

    const hasStockfish = await this.init();
    if (seq !== this.searchSeq) return [];

    if (!hasStockfish || !this.worker) {
      const fb = findBestMoveFallback(fen, { depth: 2, skillLevel: 20 });
      const res = fb.bestMove ? [fb] : [];
      options.onUpdate?.(res);
      return res;
    }

    return new Promise<EngineEval[]>((resolve) => {
      const byPv = new Map<number, EngineEval>();
      let armed = false;

      const finish = () => {
        this.clearActiveTimer();
        this.currentListeners.delete(onLine);
        if (seq !== this.searchSeq) {
          resolve([]);
          return;
        }
        const sorted = Array.from(byPv.values()).sort((a, b) => a.multipv - b.multipv);
        if (sorted.length === 0) {
          const fb = findBestMoveFallback(fen, { depth: 2, skillLevel: 20 });
          const fallbackList = fb.bestMove ? [fb] : [];
          options.onUpdate?.(fallbackList);
          resolve(fallbackList);
          return;
        }
        resolve(sorted);
      };

      this.activeTimer = setTimeout(finish, 9000);

      const onLine = (line: string) => {
        if (seq !== this.searchSeq) {
          this.clearActiveTimer();
          this.currentListeners.delete(onLine);
          resolve([]);
          return;
        }
        if (!armed) {
          if (line.includes('readyok')) {
            armed = true;
            this.worker?.postMessage(`go depth ${depth}`);
          }
          return;
        }
        const parsed = parseUciInfoLine(line, turn);
        if (parsed) {
          byPv.set(parsed.multipv, parsed);
          const sorted = Array.from(byPv.values()).sort((a, b) => a.multipv - b.multipv);
          options.onUpdate?.(sorted);
        }
        if (line.startsWith('bestmove ')) {
          finish();
        }
      };

      this.currentListeners.clear();
      this.currentListeners.add(onLine);
      this.worker!.postMessage('stop');
      this.worker!.postMessage('setoption name Skill Level value 20');
      this.worker!.postMessage(`setoption name MultiPV value ${multipv}`);
      this.worker!.postMessage(`position fen ${fen}`);
      this.worker!.postMessage('isready');
    });
  }
}
