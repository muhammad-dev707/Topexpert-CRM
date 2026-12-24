// Til darajasi belgisi (A1 … C2): har daraja o'z rangida; bo'sh bo'lsa — «—»
const tones: Record<string, string> = {
  A1: 'border-level-a-line bg-soft-2 text-control',
  A2: 'border-level-a-line bg-soft-2 text-control',
  B1: 'border-level-b1-line bg-level-b1-bg text-level-b1',
  B2: 'border-level-b2-line bg-level-b2-bg text-level-b2',
  C1: 'border-level-c1-line bg-ok-soft text-level-c1',
  C2: 'border-level-c2-line bg-level-c2-bg text-level-c2',
};

export function LevelBadge({ level }: { level?: unknown }) {
  if (!level) return <span className="text-muted">—</span>;
  const tone = tones[String(level).toUpperCase().replace(/[^A-Z0-9]/g, '')] || 'border-level-line bg-level-bg text-level';
  return (
    <span className={`inline-block min-w-level-min rounded-control border px-2.5 py-0.75 text-center text-body font-extrabold tracking-level ${tone}`}>
      {String(level)}
    </span>
  );
}
