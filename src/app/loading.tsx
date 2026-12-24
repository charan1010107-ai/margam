export default function Loading() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6">
      <div className="h-28 animate-pulse rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-rule)]" />
      <div className="grid gap-5 md:grid-cols-3">
        <div className="h-44 animate-pulse rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-rule)]" />
        <div className="h-44 animate-pulse rounded-[28px] bg-[#EDFBE2]/60 border border-[#3B8B16]/15" />
        <div className="h-44 animate-pulse rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-rule)]" />
      </div>
      <div className="h-64 animate-pulse rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-rule)]" />
    </div>
  );
}
