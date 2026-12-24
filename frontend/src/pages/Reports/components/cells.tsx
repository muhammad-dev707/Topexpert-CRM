// Hisobot jadvallaridagi umumiy ustun va katakchalar
import type { ReactNode } from 'react';
import { by, nameOf, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { ButtonLink } from '@/components/common/Button';
import { KpiGrid, KpiTile } from '@/components/common/KpiTile';
import type { ReportCol, Row } from './ReportPage';

export const idxCol: ReportCol<any> = { label: '#', render: (_, i) => i };

// Ko'rsatkichlar qatori (eski kpis())
export const Kpis = ({ items }: { items: [label: string, value: ReactNode][] }) => (
  <KpiGrid className="mb-3.5">
    {items.map(([l, v]) => <KpiTile key={l} label={l} value={v} />)}
  </KpiGrid>
);

export const studentName = (id: unknown) => nameOf('students', id as number, 'fullname');
export const StudentLink = ({ id }: { id: unknown }) => <a href={`#/students/${id}`} className="text-primary">{studentName(id)}</a>;

// Guruh nomi va tagida yo'nalishi
export const GroupCell = ({ g }: { g?: Row }) =>
  g ? <>{g.name}<br /><small className="text-muted">{nameOf('directions', g.directionId)}</small></> : <>—</>;

export const ViewBtn = ({ id }: { id: unknown }) => <ButtonLink size="sm" href={`#/students/${id}`}>Ko'rish</ButtonLink>;
export const viewCol: ReportCol<any> = { label: 'Amallar', render: r => <ViewBtn id={r.id} />, csv: () => '' };

// «Gaplashildimi» belgisi: o'quvchi yozuviga saqlanadi
export const talkCol = (key: string): ReportCol<any> => ({
  label: 'Gaplashildimi',
  render: r => (
    <label>
      <input
        type="checkbox"
        defaultChecked={!!by('students', r.id)?.[key]}
        onChange={async e => { await save('students', { ...by('students', r.id), [key]: e.target.checked }); toast('Saqlandi', 'ok'); }}
      />
      {' Ha'}
    </label>
  ),
  csv: r => (by('students', r.id)?.[key] ? 'Ha' : "Yo'q"),
});

// Jarayon chizig'i (eski .progress)
export const Progress = ({ pct, className = '', color }: { pct: number; className?: string; color?: string }) => (
  <div className={`h-2 min-w-progress overflow-hidden rounded-tag bg-chip ${className}`}>
    <i className="block h-full bg-ok" style={{ width: `${pct}%`, background: color }} />
  </div>
);
