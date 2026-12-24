// Guruh dolzarbligi: xona sig'imiga nisbatan to'ldirilganlik (eng bo'shi birinchi)
import { by, nameOf } from '@/services/store';
import { groupStudents } from '@/utils/helpers';
import { Badge } from '@/components/common/Badge';
import { idxCol, Progress } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

// to'ldirilganlik darajasi: rang (ustun), belgi turi va matni
const level = (pct: number) =>
  pct < 40 ? { color: '#ef4444', tone: 'bad' as const, text: "Yig'ilmoqda" } : pct < 70 ? { color: '#f59e0b', tone: 'warn' as const, text: "To'lib bormoqda" } : { color: '#10b981', tone: 'ok' as const, text: "To'la" };

const build = () => {
  const rows: Row[] = list('groups').map(g => { const cap = (by('rooms', g.roomId)?.capacity as number) || 20; const n = groupStudents(g.id).length; return { g, n, cap, pct: Math.round(n / cap * 100) }; }).sort((a, b) => a.pct - b.pct);
  const teacher = (r: Row) => nameOf('teachers', r.g.teacherId, 'fullname');
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi", render: teacher, csv: teacher },
    { label: 'Guruh', render: r => <a href={`#/groups/${r.g.id}`}>{r.g.name}</a>, csv: r => r.g.name },
    { label: "O'quvchilar", num: true, render: r => `${r.n}/${r.cap}` },
    { label: "To'ldirilganlik", render: r => <><Progress pct={Math.min(100, r.pct)} color={level(r.pct).color} />{` ${r.pct}%`}</>, csv: r => r.pct + '%' },
    { label: 'Guruh holati', render: r => <Badge tone={level(r.pct).tone}>{level(r.pct).text}</Badge> },
  ];
  return { cols, rows };
};

export const GroupRelevanceReport = () => <ReportPage id="grel" title="Guruh dolzarbligi" build={build} />;
