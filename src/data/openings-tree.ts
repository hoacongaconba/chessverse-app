export interface OpeningBookMove {
  san: string;
  uci: string;
  white: number;
  draws: number;
  black: number;
  averageRating: number;
}

export interface OpeningEntry {
  eco: string;
  name: string;
  nameVi: string;
  family: 'Mở (1.e4 e5)' | 'Bán mở (1.e4)' | 'Kín (1.d4 d5)' | 'Ấn Độ (1.d4 Nf6)' | 'Cánh (1.c4/Nf3)';
  movesSan: string[];
  whiteWinPct: number;
  drawPct: number;
  blackWinPct: number;
  masterGames: number;
  summaryVi: string;
  keyIdeasVi: string[];
  continuations: OpeningBookMove[];
}

export const OPENINGS_TREE: OpeningEntry[] = [
  {
    eco: 'C50',
    name: 'Italian Game',
    nameVi: 'Khai cuộc Ý (Italian Game)',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    whiteWinPct: 37,
    drawPct: 35,
    blackWinPct: 28,
    masterGames: 84200,
    summaryVi: 'Khai cuộc kinh điển lâu đời nhất, phát triển nhanh quân nhẹ và gây áp lực trực diện vào ô f7.',
    keyIdeasVi: ['Đẩy c3 và d4 chiếm trung tâm', 'Nhập thành sớm bảo vệ Vua', 'Phối hợp Mã và Tượng cánh Vua'],
    continuations: [
      { san: 'Bc5', uci: 'f8c5', white: 16200, draws: 15800, black: 11400, averageRating: 2495 },
      { san: 'Nf6', uci: 'g8f6', white: 13400, draws: 12100, black: 10200, averageRating: 2510 },
      { san: 'Be7', uci: 'f8e7', white: 2400, draws: 1900, black: 1350, averageRating: 2410 },
    ],
  },
  {
    eco: 'C53',
    name: 'Italian Game: Giuoco Piano',
    nameVi: 'Khai cuộc Ý — Giuoco Piano',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3'],
    whiteWinPct: 35,
    drawPct: 39,
    blackWinPct: 26,
    masterGames: 31800,
    summaryVi: 'Biến thể chiến lược được các siêu Đại kiện tướng hiện đại như Magnus Carlsen cực kỳ ưa chuộng.',
    keyIdeasVi: ['Xây dựng thế trận chậm chắc chắn với d3', 'Chuyển Mã b1-d2-f1-g3', 'Kiểm soát ô d4 và f5'],
    continuations: [
      { san: 'a6', uci: 'a7a6', white: 4900, draws: 5700, black: 3300, averageRating: 2560 },
      { san: 'd6', uci: 'd7d6', white: 4100, draws: 4800, black: 2900, averageRating: 2530 },
      { san: 'O-O', uci: 'e8g8', white: 3200, draws: 3500, black: 2500, averageRating: 2510 },
    ],
  },
  {
    eco: 'C60',
    name: 'Ruy Lopez (Spanish Opening)',
    nameVi: 'Khai cuộc Tây Ban Nha (Ruy Lopez)',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    whiteWinPct: 38,
    drawPct: 38,
    blackWinPct: 24,
    masterGames: 192400,
    summaryVi: 'Vua của các khai cuộc 1.e4 e5, tạo sức ép chiến lược bền bỉ lên trung tâm Đen từ nước thứ 3.',
    keyIdeasVi: ['Gây áp lực gián tiếp vào Tốt e5 thông qua Mã c6', 'Chuẩn bị c3 và d4', 'Chiếm không gian cánh Hậu'],
    continuations: [
      { san: 'a6', uci: 'a7a6', white: 52100, draws: 51200, black: 32400, averageRating: 2545 },
      { san: 'Nf6', uci: 'g8f6', white: 17500, draws: 21400, black: 11800, averageRating: 2580 },
      { san: 'Bc5', uci: 'f8c5', white: 3400, draws: 3100, black: 2200, averageRating: 2460 },
    ],
  },
  {
    eco: 'C65',
    name: 'Ruy Lopez: Berlin Defense',
    nameVi: 'Tây Ban Nha — Phòng thủ Berlin',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4'],
    whiteWinPct: 29,
    drawPct: 50,
    blackWinPct: 21,
    masterGames: 29500,
    summaryVi: 'Bức tường thép nổi tiếng từng giúp Kramnik đánh bại Kasparov năm 2000.',
    keyIdeasVi: ['Đổi Hậu sớm vào tàn cuộc Berlin', 'Đen giữ cặp Tượng bù cho cấu trúc Tốt đôi', 'Đòi hỏi kỹ thuật tàn cuộc tinh tế'],
    continuations: [
      { san: 'd4', uci: 'd2d4', white: 7200, draws: 12100, black: 5100, averageRating: 2595 },
      { san: 'Re1', uci: 'f1e1', white: 1800, draws: 2400, black: 1100, averageRating: 2540 },
    ],
  },
  {
    eco: 'C45',
    name: 'Scotch Game',
    nameVi: 'Khai cuộc Scotland (Scotch Game)',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4'],
    whiteWinPct: 37,
    drawPct: 36,
    blackWinPct: 27,
    masterGames: 42300,
    summaryVi: 'Mở ngay trung tâm ở nước thứ 3, dẫn tới các thế cờ năng động và giàu tính chiến thuật.',
    keyIdeasVi: ['Mở đường cho hai Tượng sớm', 'Tạo lợi thế không gian trung tâm', 'Tránh lý thuyết dài dòng của Ruy Lopez'],
    continuations: [
      { san: 'Nf6', uci: 'g8f6', white: 8900, draws: 9400, black: 6200, averageRating: 2525 },
      { san: 'Bc5', uci: 'f8c5', white: 7100, draws: 6800, black: 5400, averageRating: 2515 },
    ],
  },
  {
    eco: 'C42',
    name: 'Petrov’s Defense',
    nameVi: 'Phòng thủ Nga (Petrov’s Defense)',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nf3', 'Nf6'],
    whiteWinPct: 34,
    drawPct: 45,
    blackWinPct: 21,
    masterGames: 51900,
    summaryVi: 'Lựa chọn siêu chắc chắn cho Đen, phản công trực tiếp vào Tốt e4 thay vì phòng thủ thụ động.',
    keyIdeasVi: ['Đối xứng hóa trung tâm', 'Giữ cấu trúc Tốt lành mạnh', 'Phù hợp cho lối đánh kiên nhẫn'],
    continuations: [
      { san: 'Nxe5', uci: 'f3e5', white: 15200, draws: 21100, black: 9100, averageRating: 2555 },
      { san: 'd4', uci: 'd2d4', white: 4100, draws: 4800, black: 2600, averageRating: 2520 },
    ],
  },
  {
    eco: 'C30',
    name: 'King’s Gambit',
    nameVi: 'Gambit Vua (King’s Gambit)',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'f4'],
    whiteWinPct: 41,
    drawPct: 25,
    blackWinPct: 34,
    masterGames: 24700,
    summaryVi: 'Vũ khí lãng mạn thế kỷ 19: hy sinh Tốt f4 để mở cột f và tấn công bão táp vào Vua Đen.',
    keyIdeasVi: ['Loại bỏ Tốt e5 của Đen', 'Chiếm toàn bộ trung tâm bằng d4', 'Phát triển nhanh và tấn công f7'],
    continuations: [
      { san: 'exf4', uci: 'e5f4', white: 6200, draws: 3400, black: 5300, averageRating: 2440 },
      { san: 'Bc5', uci: 'f8c5', white: 1900, draws: 1400, black: 1600, averageRating: 2430 },
    ],
  },
  {
    eco: 'B20',
    name: 'Sicilian Defense',
    nameVi: 'Phòng thủ Sicilian',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'c5'],
    whiteWinPct: 36,
    drawPct: 32,
    blackWinPct: 32,
    masterGames: 412000,
    summaryVi: 'Vũ khí chiến đấu số 1 chống lại 1.e4 — tạo thế trận bất đối xứng giúp Đen chủ động đánh thắng.',
    keyIdeasVi: ['Đổi Tốt c lấy Tốt d trung tâm của Trắng', 'Phản công mạnh trên cột c bán mở', 'Đánh đôi công hai cánh'],
    continuations: [
      { san: 'Nf3', uci: 'g1f3', white: 118000, draws: 105000, black: 104000, averageRating: 2520 },
      { san: 'Nc3', uci: 'b1c3', white: 16200, draws: 14500, black: 13800, averageRating: 2470 },
      { san: 'c3', uci: 'c2c3', white: 14100, draws: 13200, black: 11900, averageRating: 2480 },
    ],
  },
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf Variation',
    nameVi: 'Sicilian — Biến Najdorf',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    whiteWinPct: 36,
    drawPct: 34,
    blackWinPct: 30,
    masterGames: 88600,
    summaryVi: 'Biến thể sắc bén và sâu sắc nhất lịch sử cờ vua, yêu thích của Bobby Fischer và Garry Kasparov.',
    keyIdeasVi: ['Kiểm soát ô b5 bằng 5...a6', 'Chuẩn bị đẩy ...e5 hoặc ...e6 linh hoạt', 'Tấn công cánh Hậu bằng ...b5 và ...Bb7'],
    continuations: [
      { san: 'Be3', uci: 'c1e3', white: 11200, draws: 10800, black: 9100, averageRating: 2560 },
      { san: 'Bg5', uci: 'c1g5', white: 10500, draws: 9600, black: 8400, averageRating: 2545 },
      { san: 'Be2', uci: 'f1e2', white: 8900, draws: 9400, black: 7100, averageRating: 2530 },
    ],
  },
  {
    eco: 'B70',
    name: 'Sicilian Defense: Dragon Variation',
    nameVi: 'Sicilian — Biến Rồng (Dragon)',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
    whiteWinPct: 40,
    drawPct: 28,
    blackWinPct: 32,
    masterGames: 32400,
    summaryVi: 'Đưa Tượng Đen lên g7 rọi lửa dọc đường chéo dài a1-h8, thường dẫn đến nhập thành trái cánh nảy lửa.',
    keyIdeasVi: ['Fianchetto Tượng lên g7', 'Hy sinh chất ...Rxc3 phá vỡ thành Vua Trắng', 'Tốc độ tấn công quyết định thắng bại'],
    continuations: [
      { san: 'Be3', uci: 'c1e3', white: 9800, draws: 6500, black: 7400, averageRating: 2515 },
      { san: 'Be2', uci: 'f1e2', white: 3100, draws: 2600, black: 2200, averageRating: 2470 },
    ],
  },
  {
    eco: 'B33',
    name: 'Sicilian Defense: Sveshnikov',
    nameVi: 'Sicilian — Biến Sveshnikov',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5'],
    whiteWinPct: 35,
    drawPct: 38,
    blackWinPct: 27,
    masterGames: 41200,
    summaryVi: 'Đen chấp nhận điểm yếu ô d5 để đổi lấy quân cực kỳ năng động và phản công ...f5 mạnh mẽ.',
    keyIdeasVi: ['Đuổi Mã Trắng khỏi trung tâm bằng ...e5', 'Phản công cánh Vua bằng ...f5', 'Trắng tranh thủ khống chế ô d5'],
    continuations: [
      { san: 'Ndb5', uci: 'd4b5', white: 13800, draws: 15200, black: 10200, averageRating: 2565 },
    ],
  },
  {
    eco: 'C00',
    name: 'French Defense',
    nameVi: 'Phòng thủ Pháp (French Defense)',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'e6', 'd4', 'd5'],
    whiteWinPct: 38,
    drawPct: 34,
    blackWinPct: 28,
    masterGames: 138000,
    summaryVi: 'Cấu trúc Tốt vững chắc e6-d5, phản công mạnh vào chân xích Tốt d4 của Trắng bằng ...c5.',
    keyIdeasVi: ['Phá vỡ trung tâm bằng ...c5 và ...f6', 'Cẩn thận giải phóng Tượng ô trắng c8', 'Đánh tàn cuộc tốt rất khỏe'],
    continuations: [
      { san: 'Nc3', uci: 'b1c3', white: 22400, draws: 19800, black: 15600, averageRating: 2520 },
      { san: 'Nd2', uci: 'b1d2', white: 16200, draws: 16400, black: 11200, averageRating: 2515 },
      { san: 'e5', uci: 'e4e5', white: 11500, draws: 9400, black: 8900, averageRating: 2490 },
    ],
  },
  {
    eco: 'B10',
    name: 'Caro-Kann Defense',
    nameVi: 'Phòng thủ Caro-Kann',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'c6', 'd4', 'd5'],
    whiteWinPct: 36,
    drawPct: 37,
    blackWinPct: 27,
    masterGames: 109000,
    summaryVi: 'Vững chắc như Phòng thủ Pháp nhưng giữ thông thoáng cho Tượng ô trắng c8 phát triển ra f5/g4.',
    keyIdeasVi: ['Cấu trúc Tốt ít điểm yếu cho tàn cuộc', 'Đưa Tượng c8 ra f5 trước khi đi ...e6', 'Phản công trung tâm bằng ...c5'],
    continuations: [
      { san: 'Nc3', uci: 'b1c3', white: 18500, draws: 19200, black: 13400, averageRating: 2530 },
      { san: 'e5', uci: 'e4e5', white: 14100, draws: 12900, black: 10400, averageRating: 2540 },
      { san: 'exd5', uci: 'e4d5', white: 9200, draws: 10100, black: 6800, averageRating: 2500 },
    ],
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense',
    nameVi: 'Phòng thủ Bắc Âu (Scandinavian)',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'd5', 'exd5', 'Qxd5'],
    whiteWinPct: 41,
    drawPct: 31,
    blackWinPct: 28,
    masterGames: 26800,
    summaryVi: 'Thách thức Tốt e4 ngay nước đầu tiên, cấu trúc đơn giản dễ học cho mọi trình độ.',
    keyIdeasVi: ['Rút Hậu an toàn về a5 hoặc d6 sau Nc3', 'Đặt chuỗi Tốt chắc chắn c6-e6', 'Phát triển nhanh các quân nhẹ'],
    continuations: [
      { san: 'Nc3', uci: 'b1c3', white: 9800, draws: 7400, black: 6400, averageRating: 2475 },
    ],
  },
  {
    eco: 'B07',
    name: 'Pirc Defense',
    nameVi: 'Phòng thủ Pirc',
    family: 'Bán mở (1.e4)',
    movesSan: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'],
    whiteWinPct: 40,
    drawPct: 31,
    blackWinPct: 29,
    masterGames: 34200,
    summaryVi: 'Khai cuộc siêu hiện đại: nhường trung tâm cho Trắng xây dựng trước rồi dùng Tượng g7 và ...e5/...c5 đánh sập.',
    keyIdeasVi: ['Fianchetto Tượng lên g7', 'Nhập thành nhanh cánh Vua', 'Phản đòn vào trung tâm ở thời điểm thích hợp'],
    continuations: [
      { san: 'Nf3', uci: 'g1f3', white: 5600, draws: 4800, black: 4100, averageRating: 2495 },
      { san: 'f4', uci: 'f2f4', white: 4900, draws: 3400, black: 3600, averageRating: 2490 },
    ],
  },
  {
    eco: 'D06',
    name: 'Queen’s Gambit',
    nameVi: 'Gambit Hậu (Queen’s Gambit)',
    family: 'Kín (1.d4 d5)',
    movesSan: ['d4', 'd5', 'c4'],
    whiteWinPct: 38,
    drawPct: 39,
    blackWinPct: 23,
    masterGames: 215000,
    summaryVi: 'Khai cuộc chiến lược hàng đầu mọi thời đại — giành quyền kiểm soát trung tâm tối đa cho Trắng.',
    keyIdeasVi: ['Đánh lệch Tốt d5 khỏi trung tâm', 'Phát triển Nc3, Nf3, Bg5/Bf4', 'Chiếm cột c bán mở'],
    continuations: [
      { san: 'e6', uci: 'e7e6', white: 38200, draws: 41200, black: 22100, averageRating: 2545 },
      { san: 'c6', uci: 'c7c6', white: 28900, draws: 30400, black: 17900, averageRating: 2535 },
      { san: 'dxc4', uci: 'd5c4', white: 11400, draws: 11800, black: 7100, averageRating: 2520 },
    ],
  },
  {
    eco: 'D30',
    name: 'Queen’s Gambit Declined',
    nameVi: 'Gambit Hậu Từ Chối (QGD)',
    family: 'Kín (1.d4 d5)',
    movesSan: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6'],
    whiteWinPct: 37,
    drawPct: 41,
    blackWinPct: 22,
    masterGames: 96400,
    summaryVi: 'Nền tảng vững như bàn thạch được dùng trong hầu hết các trận tranh ngôi Vô địch Thế giới.',
    keyIdeasVi: ['Đen bảo vệ vững chắc trung tâm d5', 'Trắng tấn công thiểu số cánh Hậu (b4-b5)', 'Đen phản kích với ...c5 hoặc ...e5'],
    continuations: [
      { san: 'cxd5', uci: 'c4d5', white: 16200, draws: 17900, black: 9100, averageRating: 2555 },
      { san: 'Bg5', uci: 'c1g5', white: 14100, draws: 15800, black: 8300, averageRating: 2545 },
      { san: 'Nf3', uci: 'g1f3', white: 13900, draws: 16100, black: 8500, averageRating: 2560 },
    ],
  },
  {
    eco: 'D10',
    name: 'Slav Defense',
    nameVi: 'Phòng thủ Slav',
    family: 'Kín (1.d4 d5)',
    movesSan: ['d4', 'd5', 'c4', 'c6'],
    whiteWinPct: 36,
    drawPct: 40,
    blackWinPct: 24,
    masterGames: 84200,
    summaryVi: 'Giữ Tốt d5 bằng c6 để không chặn đường phát triển của Tượng ô trắng c8.',
    keyIdeasVi: ['Đưa Tượng c8 ra f5 trước khi đóng e6', 'Sẵn sàng ăn ...dxc4 và giữ Tốt bằng ...b5', 'Cực kỳ cân bằng và linh hoạt'],
    continuations: [
      { san: 'Nf3', uci: 'g1f3', white: 19200, draws: 21400, black: 12100, averageRating: 2540 },
      { san: 'Nc3', uci: 'b1c3', white: 11800, draws: 12500, black: 7900, averageRating: 2530 },
    ],
  },
  {
    eco: 'D02',
    name: 'London System',
    nameVi: 'Hệ thống London (London System)',
    family: 'Kín (1.d4 d5)',
    movesSan: ['d4', 'd5', 'Bf4', 'Nf6', 'e3'],
    whiteWinPct: 37,
    drawPct: 36,
    blackWinPct: 27,
    masterGames: 44500,
    summaryVi: 'Hệ thống khai cuộc dễ nắm bắt, siêu vững chắc và dùng được trước hầu hết mọi phản ứng của Đen.',
    keyIdeasVi: ['Xây kim tự tháp Tốt c3-d4-e3', 'Đặt Mã mạnh vào tiền đồn e5', 'Phát triển nhanh và tấn công cánh Vua'],
    continuations: [
      { san: 'c5', uci: 'c7c5', white: 6900, draws: 6800, black: 5100, averageRating: 2535 },
      { san: 'e6', uci: 'e7e6', white: 5200, draws: 4900, black: 3800, averageRating: 2510 },
    ],
  },
  {
    eco: 'E00',
    name: 'Catalan Opening',
    nameVi: 'Khai cuộc Catalan',
    family: 'Ấn Độ (1.d4 Nf6)',
    movesSan: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2'],
    whiteWinPct: 39,
    drawPct: 41,
    blackWinPct: 20,
    masterGames: 56700,
    summaryVi: 'Vũ khí chiến lược sắc lẹm kết hợp Gambit Hậu và Tượng g2 khống chế toàn bộ cánh Hậu Đen.',
    keyIdeasVi: ['Tượng g2 tạo áp lực khủng khiếp lên đường chéo h1-a8', 'Chủ động hy sinh Tốt c4 để áp đảo thế trận', 'Cực kỳ khó chịu cho Đen trong tàn cuộc'],
    continuations: [
      { san: 'Be7', uci: 'f8e7', white: 11200, draws: 12100, black: 5400, averageRating: 2565 },
      { san: 'dxc4', uci: 'd5c4', white: 8900, draws: 9600, black: 4900, averageRating: 2575 },
    ],
  },
  {
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    nameVi: 'Phòng thủ Nimzo-Ấn Độ',
    family: 'Ấn Độ (1.d4 Nf6)',
    movesSan: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
    whiteWinPct: 34,
    drawPct: 40,
    blackWinPct: 26,
    masterGames: 121000,
    summaryVi: 'Một trong những phòng thủ được kính nể nhất trước 1.d4 — ghim Mã c3 và kiểm soát chặt ô e4.',
    keyIdeasVi: ['Gây Tốt chồng cánh Hậu cho Trắng bằng ...Bxc3+', 'Kiểm soát tuyệt đối ô e4', 'Phản công linh hoạt bằng ...c5 hoặc ...d5'],
    continuations: [
      { san: 'e3', uci: 'e2e3', white: 19400, draws: 22900, black: 14600, averageRating: 2550 },
      { san: 'Qc2', uci: 'd1c2', white: 14900, draws: 17100, black: 10900, averageRating: 2560 },
      { san: 'f3', uci: 'f2f3', white: 4900, draws: 4800, black: 3600, averageRating: 2535 },
    ],
  },
  {
    eco: 'E60',
    name: 'King’s Indian Defense',
    nameVi: 'Phòng thủ Ấn Độ Cánh Vua (KID)',
    family: 'Ấn Độ (1.d4 Nf6)',
    movesSan: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'],
    whiteWinPct: 40,
    drawPct: 31,
    blackWinPct: 29,
    masterGames: 114000,
    summaryVi: 'Đấu pháp rực lửa: Trắng tấn công cánh Hậu, còn Đen dồn quân bão táp đẩy ...f5 đánh thẳng Vua Trắng!',
    keyIdeasVi: ['Đẩy ...e5 khóa trung tâm rồi tổng tấn công ...f5-f4', 'Tượng g7 là linh hồn của thế trận', 'Trắng phản công cánh Hậu với c5'],
    continuations: [
      { san: 'Nf3', uci: 'g1f3', white: 24100, draws: 19200, black: 17400, averageRating: 2530 },
      { san: 'Be2', uci: 'f1e2', white: 11200, draws: 8900, black: 8200, averageRating: 2520 },
      { san: 'f3', uci: 'f2f3', white: 8900, draws: 6800, black: 6100, averageRating: 2535 },
    ],
  },
  {
    eco: 'D80',
    name: 'Grünfeld Defense',
    nameVi: 'Phòng thủ Grünfeld',
    family: 'Ấn Độ (1.d4 Nf6)',
    movesSan: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'],
    whiteWinPct: 35,
    drawPct: 42,
    blackWinPct: 23,
    masterGames: 68400,
    summaryVi: 'Vũ khí tối thượng của các kỳ thủ giàu tính toán (Svidler, Nepomniachtchi, MVL), đánh trực diện trung tâm Trắng.',
    keyIdeasVi: ['Phá vỡ trung tâm rộng lớn của Trắng bằng ...c5 và Tượng g7', 'Chấp nhận để Trắng lập cặp Tốt e4-d4 rồi vây đánh', 'Cực kỳ năng động và chính xác'],
    continuations: [
      { san: 'cxd5', uci: 'c4d5', white: 19200, draws: 23400, black: 12400, averageRating: 2565 },
      { san: 'Nf3', uci: 'g1f3', white: 6100, draws: 7200, black: 4100, averageRating: 2540 },
    ],
  },
  {
    eco: 'A10',
    name: 'English Opening',
    nameVi: 'Khai cuộc Anh (English Opening)',
    family: 'Cánh (1.c4/Nf3)',
    movesSan: ['c4'],
    whiteWinPct: 38,
    drawPct: 37,
    blackWinPct: 25,
    masterGames: 148000,
    summaryVi: 'Khai cuộc cánh cực kỳ linh hoạt, kiểm soát ô d5 từ xa và có thể chuyển sang nhiều cấu trúc khác nhau.',
    keyIdeasVi: ['Chơi giống Sicilian đảo ngược với thêm 1 nước đi', 'Đặt Tượng g2 khống chế đường chéo dài', 'Kiểm soát chặt các ô trắng'],
    continuations: [
      { san: 'Nf6', uci: 'g8f6', white: 24200, draws: 24900, black: 15800, averageRating: 2540 },
      { san: 'e5', uci: 'e7e5', white: 19800, draws: 18400, black: 13600, averageRating: 2525 },
      { san: 'c5', uci: 'c7c5', white: 14100, draws: 15600, black: 9800, averageRating: 2530 },
    ],
  },
  {
    eco: 'A04',
    name: 'Réti Opening',
    nameVi: 'Khai cuộc Réti',
    family: 'Cánh (1.c4/Nf3)',
    movesSan: ['Nf3', 'd5', 'c4'],
    whiteWinPct: 38,
    drawPct: 38,
    blackWinPct: 24,
    masterGames: 48200,
    summaryVi: 'Biểu tượng của trường phái siêu hiện đại — phát triển Mã trước rồi tấn công trung tâm Đen từ cánh.',
    keyIdeasVi: ['Fianchetto cả 2 cánh (g3-Bg2, b3-Bb2)', 'Tránh các nhánh lý thuyết bị bắt bài', 'Đẩy d3 hoặc d4 đúng thời điểm'],
    continuations: [
      { san: 'e6', uci: 'e7e6', white: 7100, draws: 7800, black: 4600, averageRating: 2535 },
      { san: 'd4', uci: 'd5d4', white: 6200, draws: 5900, black: 4400, averageRating: 2525 },
      { san: 'c6', uci: 'c7c6', white: 5400, draws: 6100, black: 3800, averageRating: 2520 },
    ],
  },
  {
    eco: 'C44',
    name: 'Vienna Game',
    nameVi: 'Khai cuộc Vienna',
    family: 'Mở (1.e4 e5)',
    movesSan: ['e4', 'e5', 'Nc3'],
    whiteWinPct: 39,
    drawPct: 31,
    blackWinPct: 30,
    masterGames: 21500,
    summaryVi: 'Bảo vệ e4 bằng Mã c3 và mở đường cho đòn tấn công sắc bén f4 ở nước tiếp theo.',
    keyIdeasVi: ['Giữ sẵn nước đẩy f4 như Gambit Vua phiên bản an toàn hơn', 'Kiểm soát chặt trung tâm d5', 'Tạo nhiều bẫy chiến thuật nhanh'],
    continuations: [
      { san: 'Nf6', uci: 'g8f6', white: 6200, draws: 5100, black: 4900, averageRating: 2480 },
      { san: 'Nc6', uci: 'b8c6', white: 3800, draws: 3100, black: 2900, averageRating: 2460 },
    ],
  },
];

export function matchOpeningFromSanHistory(movesSan: string[]): OpeningEntry | null {
  if (movesSan.length === 0) return null;
  let bestMatch: OpeningEntry | null = null;
  let bestLen = 0;

  for (const op of OPENINGS_TREE) {
    if (op.movesSan.length <= movesSan.length && op.movesSan.length > bestLen) {
      let ok = true;
      for (let i = 0; i < op.movesSan.length; i++) {
        if (op.movesSan[i] !== movesSan[i]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        bestMatch = op;
        bestLen = op.movesSan.length;
      }
    }
  }
  return bestMatch;
}
