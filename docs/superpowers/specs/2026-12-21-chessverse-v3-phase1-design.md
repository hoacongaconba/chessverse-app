# Bản Đặc tả Thiết kế — ChessVerse v3.0 (Đợt 1: Phòng Tập Đại Kiện Tướng)

- **Ngày:** 2026-12-21
- **Trạng thái:** Đang chờ duyệt (Chưa triển khai mã nguồn)
- **Phạm vi:** Đợt 1 trong lộ trình v3.0 2 đợt (Đợt 2 — Biến thể Fog of War / King of the Hill / Three-Check / Comeback Arena / Bình luận viên trực tiếp — sẽ được thiết kế thành spec độc lập sau khi Đợt 1 hoàn tất và deploy live).
- **Tài liệu ràng buộc:** [`AGENTS.md`](../../../AGENTS.md), [`docs/CHANGELOG_AND_CONTEXT.md`](../../CHANGELOG_AND_CONTEXT.md), [`DESIGN.md`](../../../DESIGN.md).

---

## 1. Mục đích & Lý do (Intent & Why)

ChessVerse v2.0 đã có nền tảng đầy đủ (Stockfish 17 WASM, Game Review 10 cấp `!!` → `??`, PvP Online, Cờ 960, giải Swiss, Daily Puzzle + Puzzle Rush, 5 chuyên đề học, Syzygy Tablebase, AI Coach tiếng Việt). Tuy nhiên, để người chơi cờ mở ChessVerse mỗi ngày **thay vì** Chess.com hay Lichess, cần giải quyết 2 khoảng trống lớn:

1. **Tinh hoa thao tác & sửa sai chưa có:** Người chơi quen Chess.com/Lichess cần **Premove**, **Zen Mode**, **Board Editor (Xếp quân tự do)** và **Retry Mistakes (Sửa lại sai lầm ngay trong Game Review)** — các công cụ vốn bị khóa paywall trên Chess.com hoặc nằm rời rạc trên Lichess.
2. **Vòng lặp tăng Elo khép kín mang bản sắc riêng (chưa có ở cả Chess.com lẫn Lichess):** Tự động biến các nước sai lầm (`?` / `×` / `??`) của chính người chơi thành **Sổ Sai Lầm ôn lặp ngắt quãng kiểu Anki**, kết hợp **Radar Mối Đe Dọa & Bản đồ Kiểm soát ô** giúp nhìn rõ nguyên nhân sai lầm bằng mắt thường, cùng **Đấu Trường Cờ Mù & Trí Nhớ** để rèn khả năng tính biến trong đầu.

---

## 2. Mục tiêu, Phi mục tiêu & Điều cấm (Goals / Non-Goals / Anti-Goals)

### Mục tiêu (Goals)
- **G1 — Cảm giác chơi chuyên nghiệp:** Hỗ trợ **Premove** mượt mà (khi đấu Bot trên `/play` và đấu PvP trên `/rooms/[code]`) và **Zen Mode** (ẩn thanh trên/dưới/footer/AI Coach để tập trung 100% vào bàn cờ).
- **G2 — Sửa sai tức thì & Ghi nhớ dài hạn:** Sau Game Review trên `/analysis`, người chơi bấm 1 chạm để **Luyện lại sai lầm (`?` / `×` / `??`)** và lưu các sai lầm đó vào **Sổ Sai Lầm Cá Nhân (`/vault`)** có lịch ôn tập Spaced Repetition (hoạt động cả khi làm khách offline bằng `localStorage` lẫn đồng bộ Neon PostgreSQL khi đăng nhập).
- **G3 — Bàn xếp quân tự do (`/editor`):** Xếp mọi thế cờ bằng chọn/kéo quân, chỉnh lượt đi & quyền nhập thành, kiểm tra luật hợp lệ thời gian thực bằng `chess.js`, gửi 1 chạm sang `/analysis` hoặc `/play?fen=...`.
- **G4 — Radar Mối Đe Dọa (Threat Radar & Control Heatmap):** Bật/tắt 1 chạm trên `/analysis` để hiển thị trực tiếp trên bàn cờ: (a) bản đồ kiểm soát ô Trắng/Đen/Tranh chấp, (b) khoanh cảnh báo quân bị treo không đủ quân bảo vệ, (c) mũi tên đỏ chỉ mối đe dọa mạnh nhất nếu đối thủ được đi ngay nước kế tiếp.
- **G5 — Đấu Trường Cờ Mù & Trí Nhớ (`/arena`):** Gồm 2 chế độ: **Luyện Trí Nhớ Thế Cờ** (nhìn 5–12 giây → xếp lại → chấm % chính xác) và **Chơi Cờ Mù** với 8 Bot Stockfish (chế độ Mờ dần / Mù hoàn toàn + nhập nước SAN bằng bàn phím + bộ đếm số lần nhìn lén).

### Phi mục tiêu (Non-Goals — Thuộc Đợt 2 hoặc ngoài phạm vi)
- Không thay đổi luật cờ tiêu chuẩn (Fog of War, King of the Hill, Three-Check, Comeback Arena, Bình luận viên trực tiếp thuộc **Đợt 2**).
- Không xây dựng WebSocket server riêng (PvP tiếp tục dùng polling + optimistic locking chuẩn Vercel Serverless).
- Không thêm thư viện UI/Chart/State mới ngoài các gói đã có trong `package.json`.

### Điều cấm (Anti-Goals — Sẽ bị coi là thất bại nếu vi phạm)
- Nhồi thêm quá nhiều tab làm vỡ/tràn thanh `Navbar` desktop hoặc `MobileBottomNav`.
- Để `chess.move()` chưa bọc `try/catch` gây crash trang khi người dùng xếp thế cờ biên hoặc premove không hợp lệ.
- Lệch schema giữa `prisma/schema.prisma` (SQLite) và `prisma/schema.postgres.prisma` (PostgreSQL Neon).
- Làm tăng Shared First Load JS đáng kể (> 115 kB) hoặc làm đỏ GitHub Actions CI / Playwright E2E / `impeccable detect`.

---

## 3. Các Phương án Đã Cân nhắc (Approaches)

| Phương án | Trọng tâm | Đánh đổi | Quyết định |
|---|---|---|---|
| **Phương án 1: Phòng Tập Đại Kiện Tướng** | Premove, Zen Mode, Retry Mistakes, Board Editor, Blunder Vault (Anki), Threat Radar, Blindfold & Memory Arena | Chưa có biến thể cờ giải trí (Fog of War / KOTH) | Được chọn làm **Đợt 1** |
| **Phương án 2: Đấu Trường Biến Thể** | Fog of War, King of the Hill, Three-Check, Puzzle Streak, Comeback Arena, Bình luận trực tiếp | Cần luật thắng/thua riêng, ít tác động trực tiếp đến nâng Elo cờ chuẩn | Được xếp vào **Đợt 2** |
| **Phương án 3: Trọn bộ v3.0 Chia 2 Đợt** | Ship sạch Đợt 1 (= PA 1) → verify & deploy live → sau đó triển khai Đợt 2 (= PA 2) | Tách làm 2 nhịp thiết kế/kiểm thử để không phình rủi ro | **Chủ dự án đã chọn** |

---

## 4. Ràng buộc Kỹ thuật (Constraints)

Tuân thủ tuyệt đối [`AGENTS.md`](../../../AGENTS.md):
- **Dual-Schema Prisma:** Bất kỳ model mới nào (`BlunderCard`) bắt buộc khai báo đồng nhất trên cả `prisma/schema.prisma` và `prisma/schema.postgres.prisma`.
- **Next.js 15 Route Handlers:** Không export helper ngoài HTTP verb (`GET`/`POST`/`PATCH`/`DELETE`) trong `src/app/api/**/route.ts`.
- **Bảo mật:** Mọi endpoint tài khoản kiểm tra `getSessionUser(request)`, chống IDOR bằng `where: { id, userId: user.id }`, chặn tài khoản Demo (`403`) khi sync dữ liệu khách.
- **Design System:** Chỉ dùng token `--cv-*` (`--cv-emerald`, `--cv-gold`, `--cv-danger`, `--cv-surface`, `--cv-ink`), giữ WCAG AA contrast, zero `impeccable detect` warnings.
- **Độ gọn (`ponytail`):** Toàn bộ logic tính toán thuần (Threat Radar, Spaced Repetition SM-2, Memory Grading, Board Editor FEN builder) đặt thành module pure TypeScript trong `src/lib/chess/` để unit test bằng Vitest < 2 giây.

---

## 5. Kiến trúc Chi tiết 6 Mô-đun Đợt 1

### 5.1. Premove & Zen Mode
- **Premove (`ChessBoard.tsx`, `PlayClient.tsx`, `RoomPlayClient.tsx`):**
  - Thêm prop tùy chọn trên `ChessBoard`:
    - `premoveEnabled?: boolean`
    - `premoveColor?: 'w' | 'b'` (màu quân của người chơi)
    - `queuedPremove?: { from: Square; to: Square; promotion?: Exclude<PieceSymbol, 'p' | 'k'> } | null`
    - `onQueuePremove?: (move: { from: Square; to: Square; promotion?: Exclude<PieceSymbol, 'p' | 'k'> } | null) => void`
  - **Hành vi:** Khi đến lượt đối thủ (`botThinking` ở `/play` hoặc lượt đối thủ ở `/rooms/[code]`), người chơi vẫn có thể click hoặc kéo quân **của màu mình** tới một ô bất kỳ (kiểm tra hình học đi quân cơ bản của loại quân đó — pseudo-legal premove không cần kiểm tra chiếu hay cản đường do đối thủ sắp đi). Ô nguồn & ô đích của premove được tô màu đỏ-hồng bán trong suốt (`rgba(239, 68, 68, 0.35)`). Click chuột phải hoặc bấm lại quân hủy premove.
  - **Thực thi tự động:** Ngay khi nước đi của đối thủ/Bot hoàn tất và chuyển lượt về phía người chơi, kiểm tra `queuedPremove` với trạng thái `Chess` mới bằng `try/catch`: nếu hợp lệ → tự động thực thi ngay lập tức (mặc định phong Hậu nếu là tốt vào hàng cuối); nếu không còn hợp lệ (ví dụ bị chiếu hoặc quân bị ăn) → hủy premove âm thầm và phát tiếng nhẹ.
- **Zen Mode (`AppShell.tsx` + `globals.css` + nút bật trên `/play`, `/rooms/[code]`, `/analysis`, `/arena`):**
  - Cơ chế siêu nhẹ không gây re-render toàn cây React: Toggle attribute `data-zen="true"` trên `document.documentElement` (kèm phím tắt `Z` khi không focus input, và một nút nổi nhỏ gọn góc trên-phải `Thoát Zen (Z)` để thoát bất cứ lúc nào).
  - Trong `globals.css`: khi `html[data-zen="true"]`, ẩn `header`, `footer`, `[data-mobile-nav]`, `[data-ai-coach-trigger]`, `[data-pwa-banner]` và căn giữa khu vực bàn cờ. Tự động tắt `data-zen` khi rời trang (cleanup trong hook `useZenMode`).

### 5.2. Sửa Lại Sai Lầm (Retry Mistakes) & Sổ Sai Lầm Cá Nhân (`/vault`)
- **Retry Mistakes ngay trên `/analysis`:**
  - Khi `reviewedList` có ít nhất 1 nước thuộc nhóm `mistake | miss | blunder`, hiện nút **"Luyện lại sai lầm (N)"** cạnh nút Đánh giá toàn ván.
  - Khi vào chế độ Retry:
    - Tự nhảy tới thế cờ `fenBefore` của sai lầm đầu tiên (tự xoay bàn cờ về màu người mắc lỗi).
    - Ẩn mũi tên gợi ý Stockfish và tắt `EvalBar` spoiler trong lúc người chơi đang nghĩ.
    - Người chơi đi 1 nước trên bàn cờ:
      - Đúng nếu trùng `bestMoveUci` HOẶC Stockfish/minimax đánh giá mất ≤ 25 cp so với `bestMove` → hiện badge xanh **"Chính xác! Bạn đã sửa được sai lầm"** và nút **"Sai lầm tiếp theo →"**.
      - Sai → rung/báo nhẹ + cho phép **Thử lại** hoặc bấm **Xem đáp án (`bestMoveSan`)**.
- **Sổ Sai Lầm Cá Nhân — Spaced Repetition (`/vault` + `src/lib/chess/blunder-vault.ts`):**
  - **Cấu trúc thẻ (`BlunderCardItem`):**
    - `id`, `fingerprint` (`fenBefore + "|" + bestMoveUci`), `fenBefore`, `moverColor`, `playedSan` (rỗng `""` nếu là thẻ tự tạo từ `/editor`), `playedQuality` (`mistake` | `miss` | `blunder` | `custom`), `bestMoveUci`, `bestMoveSan`, `cpLoss` (`0` nếu `custom`), `openingName`, `sourceLabel` (vd: *"Ván với Bot 1500"*, *"Ván Opera"*, hoặc *"Thế cờ tự tạo"*).
    - Trường Spaced Repetition (hệ hộp Leitner/SM-2 tối giản): `box` (`0..5`, tương ứng khoảng cách ôn: `0 ngày` → `1 ngày` → `3 ngày` → `7 ngày` → `14 ngày` → `30 ngày`), `nextReviewAt` (ISO timestamp), `attempts`, `solvedCount`, `createdAt`.
    - **Quy tắc chấm & cập nhật khi ôn trên `/vault` *(Quyết định kiến trúc)*:** Chấm tức thì đồng bộ (không cần bật Stockfish WASM trên `/vault`) — chấp nhận đúng nếu trùng `bestMoveUci` **hoặc** nước đi đó chiếu hết ngay lập tức (`chess.isCheckmate()`). Giải đúng ở lần đầu không xem gợi ý → `box = Math.min(5, box + 1)` và đẩy `nextReviewAt`; giải sai hoặc xem gợi ý → hạ `box = Math.max(0, box - 1)` và đặt `nextReviewAt = now` (ôn lại trong phiên). *(Lưu ý: Chế độ Retry Mistakes ngay trong `/analysis` vốn đã gắn Stockfish nên vẫn chấp nhận thêm phương án tương đương mất ≤ 25 cp).*
  - **Lưu trữ 2 lớp (Dual Persistence):**
    - **Khách / Offline:** Lưu trong `LocalProgress.blunderCards` (`localStorage`, tối đa 100 thẻ, tự chống trùng theo khóa `fingerprint`).
    - **Thành viên đã đăng nhập:** Thêm model `BlunderCard` vào **cả `prisma/schema.prisma` và `prisma/schema.postgres.prisma`** (quan hệ `userId -> User`, `@@unique([userId, fingerprint])`), kèm API `src/app/api/account/blunders/route.ts` (`GET`, `POST`) và `src/app/api/account/blunders/[id]/route.ts` (`PATCH`, `DELETE`, chống IDOR). Khi đồng bộ khách (`/api/account/sync`) cũng gộp luôn `blunderCards` (vẫn chặn Demo `403`).
  - **Giao diện `/vault` (`VaultClient.tsx`):**
    - Hiển thị số thẻ **Cần ôn hôm nay**, tổng thẻ, tỷ lệ thuộc bài (`box >= 3`).
    - Tab **Ôn tập ngay (Due Queue)**: Lần lượt đưa từng thẻ đến hạn lên bàn cờ để người chơi tự tìm nước đúng, cập nhật tiến độ tức thì.
    - Tab **Kho thẻ đã lưu**: Lọc theo loại (`Ngớ ngẩn ??`, `Bỏ lỡ ×`, `Sai lầm ?`, `Tự tạo`, `Đã thuộc`), nút xem phân tích hoặc xóa thẻ (có `ConfirmDialog`).
    - Nút **"Lưu vào Sổ Sai Lầm"** gắn trực tiếp trong banner nước đi sai và bảng Game Review trên `/analysis`.

### 5.3. Bàn Xếp Quân Tự Do (`/editor`)
- **Module thuần `src/lib/chess/board-editor.ts`:**
  - `buildFenFromSetup(boardMap, turn, castling, enPassant)` → tạo chuỗi FEN chuẩn.
  - `validateEditorPosition(fen)` → kiểm tra đầy đủ luật: có đúng 1 Vua Trắng & 1 Vua Đen, không có Tốt ở hàng 1 hoặc hàng 8, phe không đến lượt không đang bị chiếu, kiểm chứng qua `safeCreateGame(fen)`. Trả về danh sách lỗi Tiếng Việt cụ thể nếu chưa hợp lệ.
  - Bộ preset xếp nhanh: **Thế cờ khởi đầu**, **Xóa trống bàn cờ (chỉ giữ 2 Vua)**, **Tàn cuộc Vua + Tốt**, **Tàn cuộc Xe**, **Thế chiếu bí cơ bản**.
- **Giao diện `/editor` (`EditorClient.tsx`):**
  - Bảng chọn 12 quân cờ (6 Trắng, 6 Đen) + công cụ **Tẩy (Xóa ô)** + **Con trỏ kéo-thả**.
  - Click ô để đặt quân đang chọn; click ô đã có cùng quân để xóa nhanh.
  - Tùy chọn: Lượt đi (Trắng / Đen), 4 ô tick quyền Nhập thành (`K`, `Q`, `k`, `q`), xoay bàn cờ, nhập/copy FEN tức thì.
  - 3 nút hành động 1 chạm khi FEN hợp lệ:
    1. **Phân tích với Stockfish** → `/analysis?fen=<encoded>`
    2. **Đấu với Bot từ thế này** → `/play?fen=<encoded>` *(cập nhật `PlayClient.tsx` nhận thêm query `?fen=` hợp lệ!)*
    3. **Lưu thành Thẻ ôn tập (`/vault`) *(Quyết định kiến trúc)*:** Người dùng chuyển sang chế độ **"Chọn 1 nước đáp án"** ngay trên bàn cờ (đi thử 1 nước hợp lệ xác thực bằng `chess.js`, không cần load Stockfish WASM trên `/editor`), nhập nhãn gợi nhớ tùy chọn rồi lưu thẳng vào Sổ Sai Lầm với `playedQuality: 'custom'`, `bestMoveUci` & `bestMoveSan` rõ ràng.

### 5.4. Radar Mối Đe Dọa & Bản Đồ Kiểm Soát (Threat Radar — `/analysis`)
- **Module thuần `src/lib/chess/threat-radar.ts`:**
  - `analyzeThreatRadar(fen: string)`:
    - Dùng `chess.js` tính cho toàn bộ 64 ô: số quân Trắng đang tấn công (`whiteAttackers`), số quân Đen đang tấn công (`blackAttackers`), hiệu kiểm soát (`netControl = white - black`).
    - Phát hiện **Quân treo / Nguy hiểm (`hangingSquares`)**: những ô có quân mà (a) số quân đối thủ tấn công > số quân mình bảo vệ, HOẶC (b) bị tấn công bởi quân có giá trị nhỏ hơn mình (`PIECE_VALUES`). Trả kèm danh sách giải thích ngắn Tiếng Việt (vd: *"Mã trắng tại c3 đang bị Tượng đen tấn công và không có quân bảo vệ"*).
    - `buildNullMoveFen(fen: string)`: Đổi lượt đi trong FEN sang phe đối thủ (chỉ khi phe sắp mất lượt không đang bị chiếu) để engine tìm ra **mối đe dọa kế tiếp nguy hiểm nhất** của đối thủ (`threatMove: { from, to, san }`), vẽ bằng **mũi tên màu đỏ (`rgba(239, 68, 68, 0.9)`)** trên `ChessBoard`.
- **Tích hợp UI (`ChessBoard.tsx` & `AnalysisClient.tsx`):**
  - Thêm prop tùy chọn trên `ChessBoard`:
    - `heatmap?: Record<string, { white: number; black: number }> | null` (tô màu góc/nền ô cực dịu để không che mất quân cờ: xanh lá nhạt cho Trắng kiểm soát, đỏ nhạt cho Đen kiểm soát, vàng nhạt cho ô giao tranh mạnh `white >= 1 && black >= 1`).
    - `hangingSquares?: Square[]` (vòng tròn nét đứt màu cam/đỏ quanh quân đang bị treo).
    - Hỗ trợ màu mũi tên đỏ (`#cv-arrow-danger`) trong SVG overlay của `ChessBoard`.
  - Trên `/analysis`: thêm 1 công tắc **"Radar Đe Dọa"** (mặc định TẮT để giữ bàn cờ sạch; khi BẬT hiện heatmap + quân treo + hộp tóm tắt đe dọa ngắn gọn + mũi tên đỏ đe dọa của đối thủ).

### 5.5. Đấu Trường Cờ Mù & Trí Nhớ (`/arena`)
- **Module thuần `src/lib/chess/memory-arena.ts`:**
  - Bộ dữ liệu **18 thế cờ thực chiến có sẵn** chia 3 cấp độ (**Dễ**: 5–7 quân, **Trung bình**: 8–11 quân, **Cao thủ**: 12–16 quân) — toàn bộ xác thực bằng `chess.js` trong unit test (zero dữ liệu rác).
  - `gradeMemoryReconstruction(targetFen, placedPieces)` → tính `exactMatches`, `wrongSquareCount`, `missingCount`, `extraCount`, `scorePercent` (`0–100%`) và danh sách đối chiếu từng ô (xanh = đúng, cam = thiếu, đỏ = đặt thừa/sai) để người chơi xem lại ngay sau khi nộp bài!
- **Giao diện `/arena` (`ArenaClient.tsx`):**
  - **Tab 1 — Luyện Trí Nhớ Thế Cờ:** Chọn độ khó & thời gian ghi nhớ (`5s` / `8s` / `12s`) → đếm ngược hiện bàn cờ → tự xóa trống → dùng palette đặt quân lại (tái sử dụng component bảng quân của Board Editor!) → bấm **Chấm điểm** → xem đối chiếu trực quan & lưu kỷ lục cao nhất vào `localStorage`.
  - **Tab 2 — Chơi Cờ Mù (Blindfold Play):**
    - Chọn Bot (từ 8 Bot Stockfish sẵn có), chọn màu quân, chọn mức hiển thị: **Mờ 15% (Ghost)** hoặc **Mù hoàn toàn (Ẩn toàn bộ quân)** nhờ prop mới `pieceVisibility?: 'normal' | 'ghost' | 'hidden'` trên `ChessBoard`.
    - Hỗ trợ đi quân bằng **click/kéo trực tiếp trên bàn cờ mù** HOẶC **gõ ký hiệu SAN trực tiếp** (ô input `Nf3`, `e4`, `O-O` + nhấn Enter, hiển thị gợi ý lỗi nếu gõ sai luật).
    - Nút **"Nhìn lén 2 giây"** (tạm hiện quân trong 2 giây rồi tự ẩn lại, đếm số lần nhìn lén) + bật **Zen Mode** ngay trong trận.
    - **Chế độ không tính Elo *(Quyết định kiến trúc)*:** Ván Cờ Mù là phiên luyện tập **Unrated** (không trừ/cộng Elo cờ tiêu chuẩn và không ghi vào `GameRecord`), kết thúc ván sẽ hiện bảng tổng kết (Kết quả, Số nước đi, Số lần nhìn lén, kỷ lục cá nhân lưu local) kèm nút 1 chạm **"Phân tích ván này trên `/analysis`"** (truyền qua `?pgn=...`).

### 5.6. Điều hướng & Khám phá Tính năng (Không làm phình Navbar)
- **Navbar desktop:** Giữ gọn tối đa 11–12 mục (gom gọn hoặc thêm 1 mục **"Tập luyện"** dẫn tới `/arena`? Quyết định tối ưu: giữ nguyên 11 mục cốt lõi đang vừa khít màn hình desktop; đặt đường dẫn nổi bật trực tiếp tới 3 trang mới **`/vault` (Sổ Sai Lầm)**, **`/arena` (Cờ Mù & Trí Nhớ)**, **`/editor` (Xếp Quân Tự Do)** tại:
  1. Khu vực **"Phòng Tập Đại Kiện Tướng (Mới v3.0)"** ngay trên Trang chủ (`/`).
  2. Hộp tìm kiếm nhanh **`CommandSearch` (`Ctrl+K`)**.
  3. Các điểm chạm ngữ cảnh tự nhiên: `/analysis` (nút mở Sổ Sai Lầm & Xếp Quân), `/learn` (thẻ dẫn sang Cờ Mù & Trí Nhớ + Sổ Sai Lầm), `/puzzles` (liên kết Sổ Sai Lầm cá nhân), `/play` (nút Xếp thế cờ tùy chỉnh).
- **`PlayClient.tsx`:** Mở rộng đọc thêm query `?fen=` hợp lệ để nút **"Đấu với Bot từ thế này"** trên `/editor` hoạt động trơn tru 100%.

---

## 6. Chiến lược Kiểm thử & Xác minh (Verification Plan)

- **Unit Tests mới (`tests/v3-training-arena.test.ts`):**
  1. `blunder-vault.ts`: Tạo fingerprint chống trùng, tiến trình hộp SM-2 (đúng tăng box & ngày ôn, sai hạ box), lọc thẻ đến hạn hôm nay.
  2. `threat-radar.ts`: Đếm ô kiểm soát chính xác cho thế cờ chuẩn & chiến thuật, phát hiện chính xác quân treo không bảo vệ, `buildNullMoveFen` trả `null` khi đang bị chiếu (tránh tạo FEN bất hợp pháp!).
  3. `board-editor.ts`: Xây FEN chuẩn, chặn thế thiếu Vua / 2 Vua cùng màu / Tốt ở hàng 1 hoặc 8 / đối thủ đang bị chiếu.
  4. `memory-arena.ts`: Kiểm chứng 100% 18 thế cờ mẫu đều là FEN hợp lệ qua `chess.js`, kiểm chứng công thức chấm điểm 100% / bán phần / 0%.
  5. API `/api/account/blunders`: Kiểm tra 401 khi chưa đăng nhập, CRUD hợp lệ, chống IDOR khi user khác cố sửa/xóa thẻ.
- **Playwright E2E (`e2e/chessverse.spec.ts`):** Bổ sung kiểm thử render sạch (0 lỗi console/pageerror) cho `/editor`, `/vault`, `/arena` trên cả Desktop & Mobile.
- **Full Gate trước push:** `tsc --noEmit --noUnusedLocals --noUnusedParameters` + `vitest run` + `next build` + `knip` + `impeccable detect src --json` (`[]`).

---

## 7. Những phần Để mở cho Người triển khai (Left to Builder)

- Cách tổ chức nội bộ component bảng chọn quân tái sử dụng giữa `/editor` và `/arena` (ví dụ `src/components/board/PiecePalette.tsx`).
- Chi tiết micro-animation, khoảng cách padding và icon `lucide-react` phù hợp với `DESIGN.md`.
- Tối ưu độ sâu tính toán null-move threat của Threat Radar (`depth: 8` hoặc fallback minimax tức thì nếu Stockfish đang bận) để giữ độ trễ < 250ms.
