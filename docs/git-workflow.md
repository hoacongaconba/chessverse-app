# Quy trình Git & Kiểm chứng — ChessVerse

## 1. Quy ước Conventional Commits
- `feat(<scope>): ...` — Tính năng mới (`feat(pvp-960-swiss): ...`)
- `fix(<scope>): ...` — Sửa lỗi (`fix(review): ...`)
- `perf(<scope>): ...` — Tối ưu hiệu năng / RAM
- `docs: ...` — Tài liệu thiết kế, kiến trúc, hướng dẫn
- `test(<scope>): ...` — Bổ sung hoặc cập nhật kiểm thử
- `chore(<scope>): ...` — Cấu hình CI, deploy, công cụ

## 2. Checklist Bắt buộc Trước Mỗi Lần Push lên `main`
1. `npm test` — 100% Vitest pass
2. `npm run typecheck` — 0 lỗi TypeScript
3. `npm run build` — Biên dịch production sạch
4. `npm run test:e2e` — Pass Playwright E2E trên Desktop (1280×800) & Mobile (375×812) khi thay đổi UI/luồng tương tác
5. Đảm bảo không commit `.env`, `prisma/dev.db` hoặc khóa bí mật.
