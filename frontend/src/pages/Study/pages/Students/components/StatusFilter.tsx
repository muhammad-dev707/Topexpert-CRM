// «Status:» qatori — har holat tugmasida shu holatdagi talabalar soni
import { STU_ST } from '../../../lib/core';

const STATUSES = ["O'qimoqda", "Akademik ta'til", 'Boshqa', 'Sinov darsida'];
const btn = 'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-pill-sm border px-2.25 py-1 font-[inherit] text-small';

interface Props {
  value: string;
  count: (status: string) => number;
  onChange: (status: string) => void;
}

export function StatusFilter({ value, count, onChange }: Props) {
  const items: [string, string][] = [['', 'Hammasi'], ...STATUSES.map(x => [x, x] as [string, string]), ['Akademik qarzdor', 'Akademik qarzdor']];
  return (
    <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
      <b className="mr-1 text-body">Status:</b>
      {items.map(([v, l]) => {
        const [c, bg] = STU_ST[l] || ['var(--color-control)', 'var(--color-soft-2)'];
        const on = value === v;
        return (
          <button
            key={l}
            type="button"
            className={`${btn} ${on ? 'text-white' : 'border-transparent'}`}
            style={on ? { background: c, borderColor: c } : { color: c, background: bg }}
            onClick={() => onChange(v)}
          >
            {`${v ? '● ' : ''}${l} `}
            <b>{count(v)}</b>
          </button>
        );
      })}
    </div>
  );
}
