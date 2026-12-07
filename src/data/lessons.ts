export interface LessonStep {
  instructionVi: string;
  fen: string;
  expectedUci: string[]; // First move is player's expected move; optional replies follow
  tipVi: string;
}

export interface InteractiveLesson {
  id: string;
  title: string;
  durationMin: number;
  level: 'Cơ bản' | 'Trung cấp' | 'Nâng cao';
  summaryVi: string;
  steps: LessonStep[];
}

export interface LearningModule {
  id: string;
  title: string;
  descriptionVi: string;
  lessons: InteractiveLesson[];
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'mod-rules',
    title: '1. Luật chơi & Nước đi đặc biệt',
    descriptionVi: 'Làm chủ nhập thành, phong cấp, bắt tốt qua đường và cách bảo vệ Vua.',
    lessons: [
      {
        id: 'les-castling',
        title: 'Nhập thành cánh Vua (O-O)',
        durationMin: 3,
        level: 'Cơ bản',
        summaryVi: 'Đưa Vua vào góc an toàn đồng thời kích hoạt Xe h1 chỉ trong một nước đi.',
        steps: [
          {
            instructionVi: 'Kéo hoặc bấm Vua e1 sang ô g1 để thực hiện nhập thành ngắn (O-O).',
            fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
            expectedUci: ['e1g1'],
            tipVi: 'Điều kiện nhập thành: Vua và Xe chưa từng di chuyển, giữa chúng không có quân cản và Vua không bị chiếu.',
          },
        ],
      },
      {
        id: 'les-en-passant',
        title: 'Bắt Tốt qua đường (En Passant)',
        durationMin: 3,
        level: 'Cơ bản',
        summaryVi: 'Nước đi đặc biệt khi Tốt đối phương tiến 2 ô đứng ngang hàng Tốt của bạn.',
        steps: [
          {
            instructionVi: 'Tốt Đen vừa đi d7-d5. Hãy dùng Tốt e5 ăn chéo vào ô d6 để bắt Tốt qua đường!',
            fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
            expectedUci: ['e5d6'],
            tipVi: 'Bạn chỉ có thể thực hiện bắt Tốt qua đường ngay ở lượt đi kế tiếp.',
          },
        ],
      },
    ],
  },
  {
    id: 'mod-checkmates',
    title: '2. Chiếu hết căn bản',
    descriptionVi: 'Ghi nhớ các mẫu chiếu hết bắt buộc để kết thúc ván đấu dứt điểm.',
    lessons: [
      {
        id: 'les-ladder-mate',
        title: 'Chiếu hết bậc thang bằng 2 Xe',
        durationMin: 4,
        level: 'Cơ bản',
        summaryVi: 'Hai Xe phối hợp luân phiên cắt hàng ngang đẩy Vua đối thủ sát mép bàn cờ.',
        steps: [
          {
            instructionVi: 'Xe a7 đã cắt hàng 7. Hãy đưa Xe b1 lên b8 để chiếu hết ngay lập tức!',
            fen: '4k3/R7/8/8/8/8/8/1R4K1 w - - 0 1',
            expectedUci: ['b1b8'],
            tipVi: 'Luôn giữ 2 Xe so le nhau để không cản đường di chuyển của nhau.',
          },
        ],
      },
      {
        id: 'les-back-rank',
        title: 'Chiếu hết hàng ngang cuối',
        durationMin: 4,
        level: 'Cơ bản',
        summaryVi: 'Tận dụng khi đối thủ chưa mở "cửa sổ" (luft) cho Vua thoát thân.',
        steps: [
          {
            instructionVi: 'Đưa Xe e1 thẳng xuống hàng 8 để chiếu hết Vua Đen.',
            fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
            expectedUci: ['e1e8'],
            tipVi: 'Khi phòng thủ, hãy nhớ đẩy h3/g3 (hoặc h6/g6) sớm để tránh bị dính đòn này.',
          },
        ],
      },
    ],
  },
  {
    id: 'mod-tactics',
    title: '3. Chiến thuật trung cuộc',
    descriptionVi: 'Nhận diện nhanh đòn chĩa đôi, ghim quân và đòn xiên trong thực chiến.',
    lessons: [
      {
        id: 'les-knight-fork',
        title: 'Nghệ thuật Mã chĩa đôi',
        durationMin: 5,
        level: 'Trung cấp',
        summaryVi: 'Quân Mã tấn công cùng lúc 2 mục tiêu giá trị cao mà không bị chặn đường.',
        steps: [
          {
            instructionVi: 'Nhảy Mã d5 vào ô c7 để vừa chiếu Vua Đen vừa bắt Xe a8.',
            fen: 'r3k3/ppp2ppp/8/3N4/8/8/PPP2PPP/4K3 w q - 0 1',
            expectedUci: ['d5c7'],
            tipVi: 'Các quân đứng trên cùng màu ô luôn là mục tiêu lý tưởng cho Mã chĩa đôi.',
          },
        ],
      },
      {
        id: 'les-pin-attack',
        title: 'Ghim quân & Tấn công điểm yếu',
        durationMin: 5,
        level: 'Trung cấp',
        summaryVi: 'Khi một quân bị ghim trước Vua, nó hoàn toàn mất khả năng di chuyển.',
        steps: [
          {
            instructionVi: 'Đưa Xe a1 sang e1 để ghim Hậu Đen e4 thẳng vào Vua e8.',
            fen: '4k3/8/8/8/4q3/8/8/R5K1 w - - 0 1',
            expectedUci: ['a1e1'],
            tipVi: 'Quy tắc vàng: Hãy tấn công mạnh thêm vào quân đang bị ghim bằng quân giá trị thấp hơn.',
          },
        ],
      },
    ],
  },
  {
    id: 'mod-openings',
    title: '4. Nguyên tắc Khai cuộc',
    descriptionVi: '3 nguyên tắc vàng: Chiếm trung tâm, phát triển quân nhẹ và bảo vệ Vua.',
    lessons: [
      {
        id: 'les-italian-opening',
        title: 'Xây dựng khai cuộc Ý (Italian Game)',
        durationMin: 5,
        level: 'Cơ bản',
        summaryVi: 'Khai cuộc kinh điển giúp phát triển nhanh, nhắm trực diện vào ô yếu f7.',
        steps: [
          {
            instructionVi: 'Phát triển Tượng f1 lên c4 kiểm soát trung tâm và nhắm vào ô f7.',
            fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
            expectedUci: ['f1c4'],
            tipVi: 'Không di chuyển cùng một quân quá nhiều lần trong 10 nước đầu tiên.',
          },
        ],
      },
      {
        id: 'les-queens-gambit',
        title: 'Gambit Hậu (Queen’s Gambit)',
        durationMin: 5,
        level: 'Trung cấp',
        summaryVi: 'Gây áp lực ngay vào trung tâm d5 bằng nước đẩy Tốt c4.',
        steps: [
          {
            instructionVi: 'Đẩy Tốt c2 lên c4 để thách thức Tốt trung tâm d5 của Đen.',
            fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',
            expectedUci: ['c2c4'],
            tipVi: 'Đây không phải là hy sinh thực sự vì Trắng luôn dễ dàng giành lại Tốt c4 với trung tâm vượt trội.',
          },
        ],
      },
    ],
  },
  {
    id: 'mod-endgames',
    title: '5. Tàn cuộc thiết yếu',
    descriptionVi: 'Biến lợi thế nhỏ thành chiến thắng chắc chắn trong giai đoạn cuối ván.',
    lessons: [
      {
        id: 'les-opposition',
        title: 'Kỹ thuật Đối Vua (Opposition)',
        durationMin: 6,
        level: 'Nâng cao',
        summaryVi: 'Vua trở thành quân chiến đấu mạnh mẽ nhất trong tàn cuộc Tốt.',
        steps: [
          {
            instructionVi: 'Tiến Vua e5 lên f6 (hoặc d6) để giành các ô trọng yếu mở đường cho Tốt e5.',
            fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
            expectedUci: ['e6d6'],
            tipVi: 'Trong tàn cuộc Tốt, luôn đưa Vua đi phía trước Tốt thay vì đẩy Tốt trước.',
          },
        ],
      },
      {
        id: 'les-promotion-race',
        title: 'Phong Hậu quyết định',
        durationMin: 4,
        level: 'Cơ bản',
        summaryVi: 'Đẩy Tốt thông lên hàng 8 để phong Hậu và kết liễu ván đấu.',
        steps: [
          {
            instructionVi: 'Đẩy Tốt d7 lên d8 và chọn phong Hậu!',
            fen: '8/3P2k1/8/8/8/8/6K1/8 w - - 0 1',
            expectedUci: ['d7d8q'],
            tipVi: 'Cẩn thận tránh để đối thủ rơi vào thế Hòa hết nước (Stalemate) ngay sau khi bạn phong Hậu.',
          },
        ],
      },
    ],
  },
];
