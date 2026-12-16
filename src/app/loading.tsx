export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true" aria-label="Đang tải ChessVerse">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-lg bg-[var(--cv-surface-2)]" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[var(--cv-surface)]" />
        </div>
        <div className="hidden h-10 w-32 animate-pulse rounded-xl bg-[var(--cv-surface-2)] sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="aspect-square w-full max-w-[540px] animate-pulse rounded-2xl border border-[var(--cv-border)] bg-[var(--cv-surface)]" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-36 animate-pulse rounded-2xl border border-[var(--cv-border)] bg-[var(--cv-surface)]" />
          <div className="h-48 animate-pulse rounded-2xl border border-[var(--cv-border)] bg-[var(--cv-surface)]" />
          <div className="h-24 animate-pulse rounded-2xl border border-[var(--cv-border)] bg-[var(--cv-surface)]" />
        </div>
      </div>
    </div>
  );
}
