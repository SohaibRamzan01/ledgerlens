export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-[-0.02em]">
      <svg width="31" height="34" viewBox="0 0 31 34" fill="none" aria-hidden="true">
        <path d="M3 3h17v7H10v14H3V3Z" fill="currentColor" className="text-brand" />
        <path d="M14 14h14v17H14v-7h7v-3h-7v-7Z" fill="currentColor" className="text-brand" />
        <path d="m10 13 5 4-5 4v-8Z" fill="currentColor" className="text-foreground" />
      </svg>
      <span>
        Ledger<span className="text-brand">Lens</span>
      </span>
    </span>
  );
}
