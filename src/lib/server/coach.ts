import { Chess } from 'chess.js';
import { computeMaterialBalance, getGameOutcome, safeCreateGame } from '@/lib/chess/rules';
import { uciToMoveParts } from '@/lib/chess/notation';
import { findBestMoveFallback } from '@/lib/engine/minimax';
import { matchOpeningFromSanHistory } from '@/data/openings-tree';

export interface CoachRequest {
  message: string;
  fen?: string;
  movesSan?: string[];
  lastEvalCp?: number | null;
  bestMoveUci?: string | null;
}

export interface CoachReply {
  replyVi: string;
  suggestedMoveUci: string | null;
  suggestedMoveSan: string | null;
  openingName: string | null;
  mode: 'local-engine' | 'gemini-grounded';
}

export async function generateGroundedCoachReply(input: CoachRequest): Promise<CoachReply> {
  const created = input.fen ? safeCreateGame(input.fen) : null;
  const validGame = created?.ok ? created.game : null;
  const opening = input.movesSan?.length ? matchOpeningFromSanHistory(input.movesSan) : null;

  let suggestedMoveUci: string | null = null;
  let suggestedMoveSan: string | null = null;
  let evalCp = input.lastEvalCp ?? null;

  if (validGame && !validGame.isGameOver()) {
    // Prefer client Stockfish bestMoveUci ONLY if verified legal in chess.js
    if (input.bestMoveUci) {
      const parts = uciToMoveParts(input.bestMoveUci);
      if (parts) {
        try {
          const probe = new Chess(validGame.fen());
          const m = probe.move(parts);
          if (m) {
            suggestedMoveUci = input.bestMoveUci.toLowerCase();
            suggestedMoveSan = m.san;
          }
        } catch {
          // fall through to engine
        }
      }
    }

    if (!suggestedMoveUci) {
      const engineResult = findBestMoveFallback(validGame.fen(), { depth: 2, skillLevel: 20 });
      if (engineResult.bestMove) {
        const parts = uciToMoveParts(engineResult.bestMove);
        if (parts) {
          try {
            const probe = new Chess(validGame.fen());
            const m = probe.move(parts);
            if (m) {
              suggestedMoveUci = engineResult.bestMove;
              suggestedMoveSan = m.san;
              if (evalCp === null) evalCp = engineResult.scoreCp;
            }
          } catch {
            // ignore
          }
        }
      }
    }
  }

  const lines: string[] = [];
  const lowerMsg = input.message.toLowerCase();

  if (validGame) {
    const outcome = getGameOutcome(validGame);
    const turnLabel = validGame.turn() === 'w' ? 'Quân Trắng' : 'Quân Đen';
    const mat = computeMaterialBalance(validGame.fen());

    if (outcome.over) {
      lines.push(`Ván cờ đã kết thúc: **${outcome.reasonVi}** (${outcome.result}).`);
    } else {
      lines.push(`Hiện tại đang là lượt của **${turnLabel}**.`);

      if (mat.diff === 0) {
        lines.push('Cân bằng lực lượng hai bên đang ngang nhau.');
      } else if (mat.diff > 0) {
        lines.push(`Trắng đang hơn chất **+${mat.diff} điểm** vật chất.`);
      } else {
        lines.push(`Đen đang hơn chất **+${Math.abs(mat.diff)} điểm** vật chất.`);
      }

      if (validGame.inCheck()) {
        lines.push(`Vua ${turnLabel} đang bị **chiếu** — ưu tiên số 1 là hóa giải nước chiếu ngay lập tức.`);
      }

      if (evalCp !== null) {
        const pawns = (evalCp / 100).toFixed(1);
        const advantageText =
          Math.abs(evalCp) < 60
            ? 'Thế cờ đang cân bằng.'
            : evalCp > 0
              ? `Đánh giá động cơ nghiêng về **Trắng (+${pawns})**.`
              : `Đánh giá động cơ nghiêng về **Đen (${pawns})**.`;
        lines.push(advantageText);
      }

      if (suggestedMoveSan && suggestedMoveUci) {
        lines.push(
          `Nước đi mạnh nhất được xác thực hợp lệ: **${suggestedMoveSan}** (\`${suggestedMoveUci.slice(0, 2)} → ${suggestedMoveUci.slice(2, 4)}\`).`,
        );
      }
    }
  }

  if (opening) {
    lines.push(
      `Khai cuộc nhận diện: **${opening.eco} — ${opening.nameVi}**. Ý tưởng cốt lõi: ${opening.keyIdeasVi.join('; ')}.`,
    );
  }

  if (lines.length === 0 || /khai cuộc|người mới|học|tăng elo|mẹo|chiến thuật/.test(lowerMsg)) {
    if (lines.length === 0) {
      lines.push(
        'Chào bạn! Tôi là **ChessVerse AI Coach**. Để tiến bộ nhanh nhất từ 800 lên 1800 Elo, hãy kết hợp 3 thói quen mỗi ngày:',
      );
    }
    lines.push(
      '1) **Khai cuộc:** Luôn chiếm trung tâm (`e4`/`d4`), phát triển Mã & Tượng sớm và nhập thành trước nước 10 (gợi ý học *Italian Game* cho Trắng và *Caro-Kann* cho Đen).',
    );
    lines.push(
      '2) **Chiến thuật:** Giải 5–10 câu đố mỗi ngày ở mục **Giải đố** để ghi nhớ đòn chĩa đôi, ghim quân và chiếu hết hàng ngang cuối.',
    );
    lines.push(
      '3) **Kiểm tra nước đi:** Trước mỗi nước, luôn tự hỏi *"Đối thủ đang đe dọa gì?"* và kiểm tra các nước Chiếu — Ăn quân — Tấn công.',
    );
  }

  let finalReply = lines.join('\n\n');
  let mode: CoachReply['mode'] = 'local-engine';

  // Optional Gemini enhancement when GEMINI_API_KEY is configured, strictly grounded on verified facts
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const prompt = [
        'Bạn là Huấn luyện viên Cờ Vua tiếng Việt ngắn gọn, rõ ràng, thân thiện.',
        `Câu hỏi học viên: "${input.message}"`,
        `Dữ kiện đã xác thực bằng chess.js (TUYỆT ĐỐI không bịa nước đi ngoài dữ kiện):`,
        finalReply,
        'Hãy trả lời bằng tiếng Việt trong 3-5 câu mạch lạc, dễ hiểu cho người chơi cờ.',
      ].join('\n');

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
          signal: AbortSignal.timeout(5500),
        },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          finalReply = text;
          mode = 'gemini-grounded';
        }
      }
    } catch {
      // Keep local-engine grounded reply silently
    }
  }

  return {
    replyVi: finalReply,
    suggestedMoveUci,
    suggestedMoveSan,
    openingName: opening ? `${opening.eco} — ${opening.nameVi}` : null,
    mode,
  };
}
