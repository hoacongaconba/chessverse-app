'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import {
  GraduationCap,
  CheckCircle2,
  Compass,
  RotateCcw,
  Timer,
  Trophy,
  Lightbulb,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { LEARNING_MODULES, type InteractiveLesson } from '@/data/lessons';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useAuth } from '@/hooks/useAuth';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useToast } from '@/components/ui/ToastProvider';
import { playChessSound } from '@/lib/chess/sound';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

function randomSquare(): Square {
  return `${FILES[Math.floor(Math.random() * 8)]}${RANKS[Math.floor(Math.random() * 8)]}` as Square;
}

export function LearnClient() {
  const { user } = useAuth();
  const { progress, markLessonCompleted, updateBestScores } = useLocalProgress();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();

  const [mode, setMode] = useState<'curriculum' | 'coords'>('curriculum');
  const allLessons = useMemo(() => LEARNING_MODULES.flatMap((m) => m.lessons), []);
  const [activeLesson, setActiveLesson] = useState<InteractiveLesson>(allLessons[0]);
  const [stepIdx, setStepIdx] = useState(0);
  const [fen, setFen] = useState(allLessons[0].steps[0].fen);
  const [stepSolved, setStepSolved] = useState(false);
  const [hintSquares, setHintSquares] = useState<Square[]>([]);

  // Coordinate Trainer state
  const [coordRunning, setCoordRunning] = useState(false);
  const [coordTime, setCoordTime] = useState(30);
  const [coordTarget, setCoordTarget] = useState<Square>('e4');
  const [coordScore, setCoordScore] = useState(0);
  const [coordWrong, setCoordWrong] = useState(0);
  const [coordOrientation, setCoordOrientation] = useState<'w' | 'b'>('w');
  const [coordHideLabels, setCoordHideLabels] = useState(true);

  const completedSet = useMemo(() => new Set(progress.completedLessons), [progress.completedLessons]);
  const completionPct = Math.round((completedSet.size / Math.max(1, allLessons.length)) * 100);

  const selectLesson = (lesson: InteractiveLesson) => {
    setMode('curriculum');
    setActiveLesson(lesson);
    setStepIdx(0);
    setFen(lesson.steps[0].fen);
    setStepSolved(false);
    setHintSquares([]);
  };

  useEffect(() => {
    setBoardState({
      fen,
      movesSan: [],
      pageLabel: `Học cờ: ${activeLesson.title}`,
    });
  }, [fen, activeLesson.title, setBoardState]);

  const coordScoreRef = useRef(0);
  useEffect(() => {
    coordScoreRef.current = coordScore;
  }, [coordScore]);

  useEffect(() => {
    if (!coordRunning) return;
    const timer = setInterval(() => {
      setCoordTime((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [coordRunning]);

  useEffect(() => {
    if (!coordRunning || coordTime > 0) return;
    setCoordRunning(false);
    const finalScore = coordScoreRef.current;
    updateBestScores({ coordBest: finalScore });
    if (user) {
      void fetch('/api/account/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ coordBest: finalScore }),
      }).catch(() => {});
    }
    pushToast(`Hết giờ! Bạn đọc chính xác ${finalScore} ô cờ trong 30 giây.`, 'success');
  }, [coordRunning, coordTime, pushToast, updateBestScores, user]);

  const currentStep = activeLesson.steps[stepIdx] ?? activeLesson.steps[0];

  const handleLessonMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    if (stepSolved) return false;
    const played = `${from}${to}${promotion ?? ''}`.toLowerCase();
    const expected = currentStep.expectedUci[0].toLowerCase();

    if (played !== expected) {
      playChessSound('illegal', progress.soundEnabled);
      pushToast('Chưa đúng nước cần luyện — hãy đọc kỹ hướng dẫn hoặc bấm Gợi ý.', 'error');
      return false;
    }

    const chess = new Chess(fen);
    const moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    if (!moved) return false;

    setFen(chess.fen());
    setStepSolved(true);
    setHintSquares([]);
    playChessSound('end', progress.soundEnabled);
    markLessonCompleted(activeLesson.id);
    if (user) {
      void fetch('/api/account/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          lessonId: activeLesson.id,
          completed: true,
          stepsDone: activeLesson.steps.length,
          totalSteps: activeLesson.steps.length,
        }),
      }).catch(() => {});
    }
    pushToast(`Hoàn thành bài học "${activeLesson.title}"!`, 'success');
    return true;
  };

  const startCoordTrainer = () => {
    setMode('coords');
    setCoordRunning(true);
    setCoordTime(30);
    setCoordScore(0);
    setCoordWrong(0);
    setCoordTarget(randomSquare());
  };

  const handleCoordClick = (sq: Square) => {
    if (!coordRunning) return;
    if (sq === coordTarget) {
      playChessSound('move', progress.soundEnabled);
      setCoordScore((s) => s + 1);
      setCoordTarget(randomSquare());
    } else {
      playChessSound('illegal', progress.soundEnabled);
      setCoordWrong((w) => w + 1);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Học Cờ Tương Tác</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Thực hành trực tiếp từng bài trên bàn cờ và rèn phản xạ đọc tọa độ chuẩn giải đấu.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="cv-panel-subtle px-3.5 py-2 rounded-xl text-xs font-mono tabular-nums">
            Tiến độ: <strong className="text-[var(--cv-emerald)]">{completionPct}%</strong> ({completedSet.size}/{allLessons.length})
          </div>
          <div className="cv-panel-subtle px-3.5 py-2 rounded-xl text-xs font-mono tabular-nums flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[var(--cv-gold)]" />
            <span>Kỷ lục tọa độ: <strong>{progress.coordBest}</strong></span>
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode('curriculum')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] inline-flex items-center gap-2 cursor-pointer ${
            mode === 'curriculum' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Lộ trình 5 chuyên đề</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('coords')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] inline-flex items-center gap-2 cursor-pointer ${
            mode === 'coords' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Compass className="w-4 h-4 text-[var(--cv-gold)]" />
          <span>Luyện đọc tọa độ (30s)</span>
        </button>
      </div>

      {mode === 'curriculum' ? (
        <div className="grid lg:grid-cols-[minmax(0,520px)_1fr] gap-6 items-start">
          {/* Interactive Lesson Board */}
          <div className="space-y-3">
            <div className="cv-panel rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-base text-[var(--cv-ink)]">{activeLesson.title}</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] font-medium">
                  {activeLesson.level}
                </span>
              </div>
              <p className="text-sm text-[var(--cv-ink)]">{currentStep.instructionVi}</p>
              <p className="text-xs text-[var(--cv-ink-muted)]">Mẹo: {currentStep.tipVi}</p>
            </div>

            <ChessBoard
              fen={fen}
              interactive={!stepSolved}
              theme={progress.boardTheme}
              showCoordinates={progress.showCoordinates}
              hintSquares={hintSquares}
              onMove={handleLessonMove}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHintSquares([currentStep.expectedUci[0].slice(0, 2) as Square])}
                className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-[var(--cv-gold)]" />
                <span>Gợi ý quân cần đi</span>
              </button>
              <button
                type="button"
                onClick={() => selectLesson(activeLesson)}
                className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Thực hành lại</span>
              </button>
            </div>
          </div>

          {/* 5-Module Curriculum List */}
          <div className="space-y-4">
            {LEARNING_MODULES.map((mod) => (
              <div key={mod.id} className="cv-panel rounded-2xl p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-base text-[var(--cv-ink)]">{mod.title}</h3>
                  <p className="text-xs text-[var(--cv-ink-muted)]">{mod.descriptionVi}</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {mod.lessons.map((lesson) => {
                    const done = completedSet.has(lesson.id);
                    const selected = activeLesson.id === lesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => selectLesson(lesson)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)]'
                            : 'bg-[var(--cv-surface-2)]/70 border-[var(--cv-border)] hover:border-[var(--cv-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-[var(--cv-ink)] flex items-center gap-1.5">
                            {done && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cv-emerald)] shrink-0" />}
                            <span>{lesson.title}</span>
                          </span>
                          <span className="text-[11px] font-mono text-[var(--cv-ink-muted)]">
                            {lesson.durationMin}p
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--cv-ink-muted)] mt-1 line-clamp-2">
                          {lesson.summaryVi}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Coordinate Trainer View */
        <div className="grid lg:grid-cols-[minmax(0,520px)_1fr] gap-6 items-start">
          <div className="relative">
            <ChessBoard
              fen="8/8/8/8/8/8/8/8 w - - 0 1"
              orientation={coordOrientation}
              interactive={false}
              theme={progress.boardTheme}
              showCoordinates={!coordHideLabels}
              onSquareClick={handleCoordClick}
            />
            {coordRunning && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="px-6 py-3 rounded-2xl bg-[var(--cv-surface)]/90 border border-[var(--cv-gold)] font-mono text-4xl font-bold text-[var(--cv-gold)] shadow-xl">
                  {coordTarget}
                </div>
              </div>
            )}
          </div>

          <div className="cv-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Luyện đọc tọa độ ô cờ</h2>
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-gold)] inline-flex items-center gap-1.5">
                <Timer className="w-5 h-5" />
                {coordTime}s
              </span>
            </div>
            <p className="text-sm text-[var(--cv-ink-muted)]">
              Bấm chính xác vào ô tọa độ hiển thị trên bàn cờ nhanh nhất có thể trong 30 giây.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="cv-panel-subtle rounded-xl p-3 text-center">
                <div className="text-xs text-[var(--cv-ink-muted)]">Đúng</div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-emerald)]">
                  {coordScore}
                </div>
              </div>
              <div className="cv-panel-subtle rounded-xl p-3 text-center">
                <div className="text-xs text-[var(--cv-ink-muted)]">Sai</div>
                <div className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-danger)]">
                  {coordWrong}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCoordOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
              >
                Góc nhìn: {coordOrientation === 'w' ? 'Quân Trắng' : 'Quân Đen'}
              </button>
              <button
                type="button"
                onClick={() => setCoordHideLabels((h) => !h)}
                className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
              >
                {coordHideLabels ? 'Đang ẩn ký hiệu ô (Chế độ khó)' : 'Đang hiện ký hiệu ô'}
              </button>
            </div>

            <button
              type="button"
              onClick={startCoordTrainer}
              className="cv-btn-primary w-full min-h-[46px] rounded-xl text-sm cursor-pointer"
            >
              {coordRunning ? 'Chơi lại từ đầu' : 'Bắt đầu 30 giây'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
