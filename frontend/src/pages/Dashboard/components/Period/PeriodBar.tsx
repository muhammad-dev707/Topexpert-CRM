// Davr tanlash: Bugun / Haftalik / Oy / Dan - gacha va tanlangan oraliq
import { Icon } from '@/components/common/Icon';
import { TextInput } from '@/components/common/form/controls';
import type { Period, PeriodKind } from '../../dashboard.logic';

const KINDS: [PeriodKind, string][] = [['today', 'Bugun'], ['week', 'Haftalik'], ['month', 'Oy']];

function SegButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  const look = active ? 'border-primary bg-primary text-white' : 'border-seg-line bg-seg-bg text-primary';
  return <button className={`cursor-pointer rounded-control border px-5 py-1.75 ${look}`} onClick={onClick}>{children}</button>;
}

export function PeriodBar({ period, range, onChange }: { period: Period; range: [string, string]; onChange: (p: Partial<Period>) => void }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <div className="inline-flex flex-wrap gap-1.5">
        {KINDS.map(([k, l]) => <SegButton key={k} active={period.kind === k} onClick={() => onChange({ kind: k })}>{l}</SegButton>)}
        <SegButton active={period.kind === 'custom'} onClick={() => onChange({ kind: 'custom' })}><Icon name="cal" /> Dan - gacha</SegButton>
      </div>
      {period.kind === 'custom' && (
        <>
          <TextInput type="date" value={period.from} onChange={e => onChange({ from: e.target.value })} />
          <TextInput type="date" value={period.to} onChange={e => onChange({ to: e.target.value })} />
        </>
      )}
      <span className="ml-auto text-muted">{`${range[0]} — ${range[1]}`}</span>
    </div>
  );
}
