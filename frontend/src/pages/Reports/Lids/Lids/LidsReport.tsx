// Lid hisobotlari: davrda kelgan lidlar — mas'ul xodim va bosqich bo'yicha
import { inRange } from '@/utils/formatters';
import { store } from '@/services/store';
import { list } from '../../components/lib';
import { ReportPage, type Period, type ReportCol, type Row } from '../../components/ReportPage';

const build = (p: Period) => {
  const stages = list('stages').slice().sort((a, b) => a.order - b.order);
  const lids = list('lids').filter(l => inRange(l.createdAt, p.from, p.to));
  const rows: Row[] = [
    { id: 0, name: 'Barchasi', c: stages.map(s => lids.filter(l => l.stageId === s.id).length) },
    ...store.data.workers.map(w => ({ id: w.id, name: w.fullname, c: stages.map(s => lids.filter(l => l.assigneeId === w.id && l.stageId === s.id).length) })),
  ].filter(r => r.c.some(Boolean));
  const cols: ReportCol[] = [
    { label: "Mas'ul xodimlar", render: r => <b>{r.name}</b>, csv: r => r.name },
    ...stages.map((s, i): ReportCol => ({ label: s.name, num: true, render: r => r.c[i], csv: r => r.c[i] })),
  ];
  return { cols, rows };
};

export const LidsReport = () => <ReportPage id="lidrep" title="Lid hisobotlari" range build={build} />;
