// O'quvchi soni bo'yicha eng ko'p o'quvchili 3 ta ustoz
import type { Teacher } from '@/shared/types';
import { MiniTable } from './MiniTable';
import { Panel } from './Panel';

export function TopTeachersPanel({ top }: { top: { t: Teacher; n: number }[] }) {
  return (
    <Panel icon="award" color="#d97706" title="O'quvchi soni bo'yicha ustozlar (Top 3)" more="#/reports/teacher-rating">
      <MiniTable
        head={['#', 'Ustoz', 'Natija']}
        rows={top.map((x, i) => [
          i + 1,
          <a href={`#/teachers/${x.t.id}`}>{x.t.fullname}</a>,
          <><span className="mr-1.5 inline-block size-2.5 rounded-full bg-primary" />{`${x.n} `}<small className="text-muted">nafar</small></>,
        ])}
      />
    </Panel>
  );
}
