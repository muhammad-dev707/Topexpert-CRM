// «Reyting» tabi: o'rtacha baho, keyin kelgan darslar soni bo'yicha
import { DataTable, type Column } from '@/components/common/DataTable';
import { sum, type Enr, type Rec } from '../../../lib/core';
import { records } from '../groupDetail.logic';

interface Row { id: number; name: string; avg: number; present: number; coins: number }

export function RatingTab({ group: g, sts }: { group: Rec; sts: (Enr & { student: Rec })[] }) {
  const rows: Row[] = sts.map(e => {
    const gs = records('grades').filter(a => a.groupId === g.id && a.studentId === e.studentId && a.grade).map(a => a.grade);
    const present = records('attendance').filter(a => a.groupId === g.id && a.studentId === e.studentId && a.status === 'Keldi').length;
    return { id: e.studentId, name: e.student.fullname, avg: gs.length ? sum(gs) / gs.length : 0, present, coins: e.student.coins || 0 };
  }).sort((a, b) => b.avg - a.avg || b.present - a.present);
  const cols: Column<Row>[] = [
    { label: "O'rin", render: (_, i) => i },
    { label: 'Talaba', render: r => r.name },
    { label: "O'rtacha baho", render: r => (r.avg ? r.avg.toFixed(2) : '—') },
    { label: 'Kelgan darslar', render: r => r.present },
    { label: 'Tangalar', render: r => r.coins },
  ];
  return <DataTable id="gr" cols={cols} rows={rows} rowKey={r => r.id} />;
}
