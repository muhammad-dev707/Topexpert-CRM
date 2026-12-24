// Qarzdorlik qidiruvi: ikonka, maydon va tozalash tugmasi bitta ramkada
import { Icon } from '@/components/common/Icon';

export function DebtSearch({ value, onChange, onClear }: { value: string; onChange: (v: string) => void; onClear: () => void }) {
  return (
    <label className="relative flex h-10 w-[min(var(--spacing-fin-search),100%)] items-center rounded-control border border-input-line bg-white text-faint focus-within:border-primary focus-within:shadow-focus max-fin-narrow:w-full">
      <Icon name="search" className="pointer-events-none absolute left-3 size-4.25 shrink-0 align-[-0.2em]" />
      <input
        placeholder="O'quvchi ismini kiriting..."
        autoComplete="off"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="h-9.5 w-full max-w-full rounded-control border-0 bg-white py-2 pr-10 pl-9.5 font-[inherit] text-control shadow-none outline-none"
      />
      <button
        type="button"
        title="Qidiruvni tozalash"
        hidden={!value}
        onClick={onClear}
        className="absolute right-1.5 size-7 cursor-pointer rounded-badge border-0 bg-soft-2 p-0 font-[inherit] text-hint"
      >
        <Icon name="x" className="size-3.5 shrink-0 align-[-0.2em]" />
      </button>
    </label>
  );
}
