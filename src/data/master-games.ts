export interface MasterGame {
  id: string;
  title: string;
  white: string;
  black: string;
  whiteElo: number;
  blackElo: number;
  year: number;
  event: string;
  eco: string;
  opening: string;
  result: '1-0' | '0-1' | '1/2-1/2';
  summaryVi: string;
  pgn: string;
}

// 10 verified iconic real Grandmaster games (every PGN strictly verified parseable in tests/server-data.test.ts)
export const MASTER_GAMES: MasterGame[] = [
  {
    id: 'opera-game-morphy-1858',
    title: 'Ván cờ Nhà Hát Opera (The Opera Game)',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    whiteElo: 2690,
    blackElo: 2100,
    year: 1858,
    event: 'Paris Opera House',
    eco: 'C41',
    opening: 'Philidor Defense',
    result: '1-0',
    summaryVi: 'Kiệt tác kinh điển nhất mọi thời đại về tốc độ phát triển quân, hy sinh Hậu chiếu hết trên cột d.',
    pgn: `[Event "Paris Opera"]
[White "Paul Morphy"]
[Black "Duke Karl & Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'game-of-the-century-fischer-1956',
    title: 'Ván cờ Thế Kỷ — Bobby Fischer 13 tuổi',
    white: 'Donald Byrne',
    black: 'Bobby Fischer',
    whiteElo: 2550,
    blackElo: 2450,
    year: 1956,
    event: 'Rosenwald Memorial, New York',
    eco: 'D92',
    opening: 'Grünfeld Defense',
    result: '0-1',
    summaryVi: 'Cậu bé 13 tuổi Bobby Fischer hy sinh Hậu ở nước 17 (...Be6!!) để tạo cơn lốc phối hợp Tượng-Mã-Xe chiếu hết.',
    pgn: `[Event "Rosenwald Memorial"]
[White "Donald Byrne"]
[Black "Bobby Fischer"]
[Result "0-1"]

1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2# 0-1`,
  },
  {
    id: 'kasparov-immortal-1999',
    title: 'Ván cờ Bất Tử của Kasparov (vs Topalov)',
    white: 'Garry Kasparov',
    black: 'Veselin Topalov',
    whiteElo: 2812,
    blackElo: 2700,
    year: 1999,
    event: 'Hoogovens Wijk aan Zee',
    eco: 'B07',
    opening: 'Pirc Defense',
    result: '1-0',
    summaryVi: 'Nước đi 24.Rxd4!! mở màn cuộc săn Vua ngoạn mục xuyên toàn bộ bàn cờ từ e8 xuống tận a1.',
    pgn: `[Event "Hoogovens"]
[White "Garry Kasparov"]
[Black "Veselin Topalov"]
[Result "1-0"]

1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7 1-0`,
  },
  {
    id: 'carlsen-karjakin-wcc-2016',
    title: 'Nước Hy Sinh Hậu Bảo Vệ Ngôi Vua 2016',
    white: 'Magnus Carlsen',
    black: 'Sergey Karjakin',
    whiteElo: 2853,
    blackElo: 2772,
    year: 2016,
    event: 'World Chess Championship Rapid Tiebreak',
    eco: 'B54',
    opening: 'Sicilian Defense',
    result: '1-0',
    summaryVi: 'Ván quyết định ngôi Vô địch Thế giới 2016 kết thúc bằng nước đi huyền thoại 50.Qh6+!! ép chiếu hết không thể đỡ.',
    pgn: `[Event "World Championship Tiebreak"]
[White "Magnus Carlsen"]
[Black "Sergey Karjakin"]
[Result "1-0"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. f3 e5 6. Nb3 Be7 7. c4 a5 8. Be3 a4 9. Nc1 O-O 10. Nc3 Qa5 11. Qd2 Na6 12. Be2 Nc5 13. O-O Bd7 14. Rb1 Rfc8 15. b4 axb3 16. axb3 Qd8 17. Nd3 Ne6 18. Nb4 Bc6 19. Rfd1 h5 20. Bf1 h4 21. Qf2 Nd7 22. g3 Ra3 23. Bh3 Rca8 24. Nc2 R3a6 25. Nb4 Ra5 26. Nc2 b6 27. Rd2 Qc7 28. Rbd1 Bf8 29. gxh4 Nf4 30. Bxf4 exf4 31. Bxd7 Qxd7 32. Nb4 Ra3 33. Nxc6 Qxc6 34. Nb5 Rxb3 35. Nd4 Qxc4 36. Nxb3 Qxb3 37. Qe2 Be7 38. Kg2 Qe6 39. h5 Ra3 40. Rd3 Ra2 41. R3d2 Ra3 42. Rd3 Ra7 43. Rd5 Rc7 44. Qd2 Qf6 45. Rf5 Qh4 46. Rc1 Ra7 47. Qxf4 Ra2+ 48. Kh1 Qf2 49. Rc8+ Kh7 50. Qh6+ 1-0`,
  },
  {
    id: 'le-quang-liem-carlsen-oslo-2022',
    title: 'Lê Quang Liêm đánh bại Vua Cờ Magnus Carlsen',
    white: 'Lê Quang Liêm',
    black: 'Magnus Carlsen',
    whiteElo: 2709,
    blackElo: 2864,
    year: 2022,
    event: 'Oslo Esports Cup (Champions Chess Tour)',
    eco: 'D37',
    opening: 'Queen’s Gambit Declined',
    result: '1-0',
    summaryVi: 'Chiến thắng lịch sử của Đại kiện tướng số 1 Việt Nam trước Magnus Carlsen bằng lối đánh sắc bén và chuẩn xác ở tàn cuộc.',
    pgn: `[Event "Oslo Esports Cup"]
[White "Lê Quang Liêm"]
[Black "Magnus Carlsen"]
[Result "1-0"]

1. d4 Nf6 2. c4 e6 3. Nf3 d5 4. Nc3 Be7 5. Bf4 O-O 6. e3 c5 7. dxc5 Bxc5 8. Qc2 Nc6 9. a3 Qa5 10. Rd1 Re8 11. Nd2 e5 12. Bg5 d4 13. Nb3 Qd8 14. Nxc5 Qa5 15. Nb3 Qd8 16. Nd5 Be6 17. Nxf6+ gxf6 18. Bh6 f5 19. exd4 exd4 20. Be2 Qh4 21. Bc1 f4 22. O-O Bg4 23. Bxg4 Qxg4 24. Nxd4 Nxd4 25. Rxd4 Re2 26. Qd3 Rae8 27. Rxf4 Qe6 28. h3 Re1 29. Rg4+ Kh8 30. Qc3+ f6 31. Rxe1 Qxe1+ 32. Qxe1 Rxe1+ 33. Kh2 Rxc1 34. b4 Rc3 35. c5 Rxa3 36. b5 Rc3 37. b6 a5 38. c6 Rxc6 39. Ra4 Rxb6 40. Rxa5 1-0`,
  },
  {
    id: 'tal-larsen-1965',
    title: 'Ảo thuật gia Mikhail Tal tấn công bão táp',
    white: 'Mikhail Tal',
    black: 'Bent Larsen',
    whiteElo: 2700,
    blackElo: 2660,
    year: 1965,
    event: 'Candidates Semifinal Game 10',
    eco: 'B82',
    opening: 'Sicilian Defense: Scheveningen',
    result: '1-0',
    summaryVi: 'Mikhail Tal hy sinh Mã ở nước 16 (16.Nd5!) mở toang cột e và nghiền nát hàng thủ Larsen.',
    pgn: `[Event "Candidates Semifinal"]
[White "Mikhail Tal"]
[Black "Bent Larsen"]
[Result "1-0"]

1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 e6 5. Nc3 d6 6. Be3 Nf6 7. f4 Be7 8. Qf3 O-O 9. O-O-O Qc7 10. Ndb5 Qb8 11. g4 a6 12. Nd4 Nxd4 13. Bxd4 b5 14. g5 Nd7 15. Bd3 b4 16. Nd5 exd5 17. exd5 f5 18. Rde1 Rf7 19. h4 Bb7 20. Bxf5 Rxf5 21. Rxe7 Ne5 22. Qe4 Qf8 23. fxe5 Rf4 24. Qe3 Rf3 25. Qe2 Qxe7 26. Qxf3 dxe5 27. Re1 Rd8 28. Rxe5 Qd6 29. Qf4 Rf8 30. Qe4 b3 31. axb3 Rf1+ 32. Kd2 Qb4+ 33. c3 Qd6 34. Bc5 Qxc5 35. Re8+ Rf8 36. Qe6+ Kh8 37. Qf7 1-0`,
  },
  {
    id: 'karpov-unizcker-1974',
    title: 'Anatoly Karpov — Bậc thầy bóp nghẹt thế trận (24.Ba7!)',
    white: 'Anatoly Karpov',
    black: 'Wolfgang Unzicker',
    whiteElo: 2700,
    blackElo: 2535,
    year: 1974,
    event: 'Nice Olympiad',
    eco: 'C98',
    opening: 'Ruy Lopez: Closed',
    result: '1-0',
    summaryVi: 'Tuyệt đỉnh nghệ thuật khống chế vị trí: Karpov cắm Tượng vào ô a7 khóa chặt cột a và làm tê liệt hoàn toàn cánh Hậu Đen.',
    pgn: `[Event "Nice Olympiad"]
[White "Anatoly Karpov"]
[Black "Wolfgang Unzicker"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 Nc6 13. d5 Nd8 14. a4 Rb8 15. axb5 axb5 16. b4 Nb7 17. Nf1 Bd7 18. Be3 Ra8 19. Qd2 Rfc8 20. Bd3 g6 21. Ng3 Bf8 22. Ra2 c4 23. Bb1 Qd8 24. Ba7 Ne8 25. Bc2 Nc7 26. Rea1 Qe7 27. Bb1 Be8 28. Ne2 Nd8 29. Nh2 Bg7 30. f4 f6 31. f5 g5 32. Bc2 Bf7 33. Ng3 Nb7 34. Bd1 h6 35. Bh5 Qe8 36. Qd1 Nd8 37. Ra3 Kf8 38. R1a2 Kg8 39. Ng4 Kf8 40. Ne3 Kg8 41. Bxf7+ Nxf7 42. Qh5 Nd8 43. Qg6 Kf8 44. Nh5 1-0`,
  },
  {
    id: 'judit-polgar-kasparov-2002',
    title: 'Judit Polgár đánh bại Garry Kasparov',
    white: 'Judit Polgár',
    black: 'Garry Kasparov',
    whiteElo: 2681,
    blackElo: 2838,
    year: 2002,
    event: 'Russia vs Rest of the World',
    eco: 'C67',
    opening: 'Ruy Lopez: Berlin Defense',
    result: '1-0',
    summaryVi: 'Nữ kỳ thủ mạnh nhất lịch sử Judit Polgár xé toạc phòng thủ Berlin của Kasparov một cách đầy uy lực.',
    pgn: `[Event "Russia vs Rest of the World"]
[White "Judit Polgár"]
[Black "Garry Kasparov"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8 9. Nc3 h6 10. Rd1+ Ke8 11. h3 Be7 12. Ne2 Nh4 13. Nxh4 Bxh4 14. Be3 Bf5 15. Nd4 Bh7 16. g4 Be7 17. Kg2 h5 18. Nf5 Bf8 19. Kf3 Bg6 20. Rd2 hxg4+ 21. hxg4 Rh3+ 22. Kg2 Rh7 23. Kg3 f6 24. Bf4 Bxf5 25. gxf5 fxe5 26. Re1 Bd6 27. Bxe5 Kd7 28. c4 c5 29. Bxd6 cxd6 30. Re6 Rah8 31. Rexd6+ Kc8 32. R2d5 Rh3+ 33. Kg2 Rh2+ 34. Kf3 R2h3+ 35. Ke4 b6 36. Rc6+ Kb8 37. Rd7 Rh2 38. Ke3 Rf8 39. Rcc7 Rxf5 40. Rb7+ Kc8 41. Rdc7+ Kd8 42. Rxg7 1-0`,
  },
  {
    id: 'anand-aronian-2013',
    title: 'Viswanathan Anand — Ván cờ Bất Tử Wijk aan Zee 2013',
    white: 'Levon Aronian',
    black: 'Viswanathan Anand',
    whiteElo: 2802,
    blackElo: 2772,
    year: 2013,
    event: 'Tata Steel Chess',
    eco: 'D47',
    opening: 'Semi-Slav Defense: Meran',
    result: '0-1',
    summaryVi: 'Anand cầm quân Đen tung chuỗi hy sinh Tượng-Mã ngoạn mục (...Bc5!! ...Nde5!!) đánh bại Aronian chỉ sau 23 nước.',
    pgn: `[Event "Tata Steel"]
[White "Levon Aronian"]
[Black "Viswanathan Anand"]
[Result "0-1"]

1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3 Bd6 9. O-O O-O 10. Qc2 Bb7 11. a3 Rc8 12. Ng5 c5 13. Nxh7 Ng4 14. f4 cxd4 15. exd4 Bc5 16. Be2 Nde5 17. Bxg4 Bxd4+ 18. Kh1 Nxg4 19. Nxf8 f5 20. Ng6 Qf6 21. h3 Qxg6 22. Qe2 Qh5 23. Qd3 Be3 0-1`,
  },
  {
    id: 'nakamura-caruana-2023',
    title: 'Hikaru Nakamura tốc chiến phòng thủ Sicilian',
    white: 'Hikaru Nakamura',
    black: 'Fabiano Caruana',
    whiteElo: 2775,
    blackElo: 2764,
    year: 2023,
    event: 'Norway Chess',
    eco: 'B30',
    opening: 'Sicilian Defense: Rossolimo',
    result: '1-0',
    summaryVi: 'Lối đánh thực dụng hiện đại của Nakamura: kiểm soát chắc chắn các ô đen và bứt tốc cực nhanh khi đối thủ cạn giờ.',
    pgn: `[Event "Norway Chess"]
[White "Hikaru Nakamura"]
[Black "Fabiano Caruana"]
[Result "1-0"]

1. e4 c5 2. Nf3 Nc6 3. Bb5 e6 4. Bxc6 bxc6 5. d3 Ne7 6. Qe2 d6 7. e5 Ng6 8. h4 h5 9. exd6 Bxd6 10. Nc3 e5 11. Ne4 Bg4 12. Be3 O-O 13. Nxd6 Qxd6 14. O-O-O Qd5 15. Kb1 Rab8 16. Bc1 Rfe8 17. Qe4 Qxe4 18. dxe4 Rb4 19. Rhe1 Bxf3 20. gxf3 Nxh4 21. Rd3 Ng6 22. Red1 h4 23. Rd7 Nf8 24. Rxa7 Ne6 25. c3 Rbb8 26. Rh1 g5 27. Kc2 Kg7 28. Ra6 Rh8 29. Rxc6 Rbc8 30. Rd6 Rcd8 31. Rd5 f6 32. Be3 Kf7 33. a4 h3 34. a5 1-0`,
  },
];
