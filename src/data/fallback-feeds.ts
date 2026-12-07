import type { NewsArticle } from '@/lib/server/rss-parser';

export interface LeaderboardPlayer {
  rank: number;
  username: string;
  title?: string;
  rating: number;
  country?: string;
  avatarUrl?: string | null;
  profileUrl: string;
  source: 'Lichess' | 'Chess.com';
}

export interface TvChannelSnapshot {
  channel: string;
  channelVi: string;
  gameId: string;
  white: { name: string; title?: string; rating: number };
  black: { name: string; title?: string; rating: number };
  fen: string;
  pgn: string;
  movesSan: string[];
  lichessUrl: string;
}

export const FALLBACK_NEWS: NewsArticle[] = [
  {
    id: 'fallback-news-1',
    title: 'FIDE World Championship & Chuỗi giải Siêu Đại Kiện Tướng: Xu hướng khai cuộc mới 2026',
    summary: 'Phân tích các biến thể Italian Game, Catalan và Sicilian Sveshnikov đang thống trị các giải đấu đỉnh cao hiện đại.',
    url: 'https://www.chess.com/news',
    source: 'Chess.com News',
    category: 'Giải đấu',
    publishedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    imageUrl: null,
  },
  {
    id: 'fallback-news-2',
    title: 'Stockfish 17 & NNUE: Cách tận dụng engine hiệu quả để cải thiện Elo thực chiến',
    summary: 'Hướng dẫn đọc Eval Bar, phân tích MultiPV và nhận diện các sai lầm chiến lược thay vì chỉ học vẹt nước đi máy.',
    url: 'https://lichess.org/blog',
    source: 'Lichess Blog',
    category: 'Công nghệ & Cộng đồng',
    publishedAt: new Date(Date.now() - 8 * 3600_000).toISOString(),
    imageUrl: null,
  },
  {
    id: 'fallback-news-3',
    title: 'Lộ trình từ 800 lên 1800 Elo: Tập trung giải đố chiến thuật và tàn cuộc Tốt',
    summary: '80% các ván cờ phong trào được quyết định bởi đòn chiến thuật 2–3 nước và kỹ thuật tàn cuộc cơ bản.',
    url: 'https://lichess.org/blog',
    source: 'Lichess Blog',
    category: 'Chiến thuật & Học tập',
    publishedAt: new Date(Date.now() - 24 * 3600_000).toISOString(),
    imageUrl: null,
  },
];

export const FALLBACK_LEADERBOARD: Record<string, LeaderboardPlayer[]> = {
  blitz: [
    { rank: 1, username: 'DrNykterstein', title: 'GM', rating: 3340, profileUrl: 'https://lichess.org/@/DrNykterstein', source: 'Lichess' },
    { rank: 2, username: 'Alireza2003', title: 'GM', rating: 3295, profileUrl: 'https://lichess.org/@/Alireza2003', source: 'Lichess' },
    { rank: 3, username: 'DanielNaroditsky', title: 'GM', rating: 3240, profileUrl: 'https://lichess.org/@/DanielNaroditsky', source: 'Lichess' },
    { rank: 4, username: 'Hikaru', title: 'GM', rating: 3228, profileUrl: 'https://www.chess.com/member/hikaru', source: 'Chess.com' },
    { rank: 5, username: 'LeQuangLiem', title: 'GM', rating: 3095, profileUrl: 'https://www.chess.com/member/liemle', source: 'Chess.com' },
  ],
  bullet: [
    { rank: 1, username: 'Alireza2003', title: 'GM', rating: 3360, profileUrl: 'https://lichess.org/@/Alireza2003', source: 'Lichess' },
    { rank: 2, username: 'DrNykterstein', title: 'GM', rating: 3325, profileUrl: 'https://lichess.org/@/DrNykterstein', source: 'Lichess' },
    { rank: 3, username: 'penguingim1', title: 'GM', rating: 3260, profileUrl: 'https://lichess.org/@/penguingim1', source: 'Lichess' },
  ],
  rapid: [
    { rank: 1, username: 'MagnusCarlsen', title: 'GM', rating: 2945, profileUrl: 'https://www.chess.com/member/magnuscarlsen', source: 'Chess.com' },
    { rank: 2, username: 'FabianoCaruana', title: 'GM', rating: 2890, profileUrl: 'https://www.chess.com/member/fabianocaruana', source: 'Chess.com' },
    { rank: 3, username: 'LeQuangLiem', title: 'GM', rating: 2815, profileUrl: 'https://www.chess.com/member/liemle', source: 'Chess.com' },
  ],
  classical: [
    { rank: 1, username: 'MagnusCarlsen', title: 'GM', rating: 2831, profileUrl: 'https://lichess.org/@/DrNykterstein', source: 'Lichess' },
    { rank: 2, username: 'FabianoCaruana', title: 'GM', rating: 2805, profileUrl: 'https://lichess.org', source: 'Lichess' },
    { rank: 3, username: 'Hikaru', title: 'GM', rating: 2802, profileUrl: 'https://www.chess.com/member/hikaru', source: 'Chess.com' },
  ],
};

export const FALLBACK_TV_CHANNELS: TvChannelSnapshot[] = [
  {
    channel: 'best',
    channelVi: 'Trận Đỉnh Cao Nhất',
    gameId: 'featured-demo',
    white: { name: 'DrNykterstein', title: 'GM', rating: 3285 },
    black: { name: 'Alireza2003', title: 'GM', rating: 3260 },
    fen: 'r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 4 8',
    pgn: '1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. Nc3 Be7 5. e3 O-O 6. Be2 Nc6 7. O-O',
    movesSan: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'd5', 'Nc3', 'Be7', 'e3', 'O-O', 'Be2', 'Nc6', 'O-O'],
    lichessUrl: 'https://lichess.org/tv',
  },
];
