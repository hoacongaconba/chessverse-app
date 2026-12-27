import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Tên cần ít nhất 2 ký tự').max(60, 'Tên tối đa 60 ký tự'),
  email: z.string().trim().email('Email không hợp lệ').max(120).toLowerCase(),
  password: z
    .string()
    .min(8, 'Mật khẩu cần ít nhất 8 ký tự')
    .max(100)
    .regex(/[A-Z]/, 'Mật khẩu cần ít nhất 1 chữ in hoa')
    .regex(/[0-9]/, 'Mật khẩu cần ít nhất 1 chữ số'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(100),
});

export const saveGameSchema = z.object({
  clientRefId: z.string().max(80).optional(),
  mode: z.enum(['bot', 'local', 'analysis']).default('bot'),
  opponentName: z.string().trim().min(1).max(80),
  opponentElo: z.number().int().min(200).max(3500).default(1200),
  playerColor: z.enum(['w', 'b']).default('w'),
  result: z.enum(['1-0', '0-1', '1/2-1/2']),
  outcome: z.enum(['win', 'loss', 'draw']),
  timeControl: z.string().max(20).default('10+0'),
  openingName: z.string().max(120).default('Standard'),
  movesCount: z.number().int().min(0).max(500).default(0),
  pgn: z.string().max(20000),
  finalFen: z.string().max(200),
  accuracy: z.number().min(0).max(100).nullable().optional(),
  eloAfter: z.number().int().min(200).max(3500).default(1200),
});

export const puzzleProgressSchema = z.object({
  puzzleId: z.string().trim().min(1).max(80),
  solved: z.boolean(),
  rating: z.number().int().min(400).max(3200).default(1200),
  theme: z.string().max(50).default('tactics'),
  ratingDelta: z.number().int().min(-50).max(50).optional(),
});

export const lessonProgressSchema = z.object({
  lessonId: z.string().trim().min(1).max(80),
  completed: z.boolean(),
  stepsDone: z.number().int().min(0).max(50).default(1),
  totalSteps: z.number().int().min(1).max(50).default(1),
});

export const preferencesSchema = z.object({
  themeMode: z.enum(['dark', 'light']).optional(),
  boardTheme: z.enum(['emerald', 'obsidian', 'walnut', 'arctic']).optional(),
  soundEnabled: z.boolean().optional(),
  showCoordinates: z.boolean().optional(),
  puzzleRushBest: z.number().int().min(0).max(500).optional(),
  coordBest: z.number().int().min(0).max(500).optional(),
});

export const blunderCardCreateSchema = z.object({
  fenBefore: z.string().trim().min(10).max(200),
  moverColor: z.enum(['w', 'b']),
  playedSan: z.string().trim().max(20).default(''),
  playedQuality: z.enum(['mistake', 'miss', 'blunder', 'custom']).default('blunder'),
  bestMoveUci: z
    .string()
    .trim()
    .regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/i, 'Nước đi UCI không hợp lệ'),
  bestMoveSan: z.string().trim().min(1).max(20),
  cpLoss: z.number().int().min(0).max(20000).default(0),
  openingName: z.string().trim().max(120).default('Cờ tiêu chuẩn'),
  sourceLabel: z.string().trim().max(120).default('Phân tích ván đấu'),
});

export const blunderCardReviewSchema = z.object({
  solvedCleanly: z.boolean(),
});

export const guestSyncSchema = z.object({
  solvedPuzzles: z.array(z.string().max(80)).max(200).default([]),
  completedLessons: z.array(z.string().max(80)).max(100).default([]),
  puzzleRushBest: z.number().int().min(0).max(500).optional(),
  coordBest: z.number().int().min(0).max(500).optional(),
  games: z.array(saveGameSchema).max(50).default([]),
  blunderCards: z.array(blunderCardCreateSchema).max(100).default([]),
});

export const aiCoachSchema = z.object({
  message: z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001F\u007F]/g, ' ').trim())
    .refine((s) => s.length >= 1 && s.length <= 500, 'Câu hỏi cần từ 1 đến 500 ký tự.'),
  fen: z.string().max(200).optional(),
  movesSan: z.array(z.string().max(20)).max(300).optional(),
  lastEvalCp: z.number().min(-20000).max(20000).nullable().optional(),
  bestMoveUci: z.string().max(10).nullable().optional(),
});
