// «Tarix» tabi: guruhdan chiqarilganlar va qo'shilganlar (yangisi tepada)
import { nameOf } from '@/shared/legacy';
import { Empty } from '../../../../../components/Empty';
import { fdate, type Enr, type Rec } from '../../../../../lib/core';
import { records } from '../groupDetail.logic';

export function GroupHistoryTab({ group: g, sts }: { group: Rec; sts: (Enr & { student: Rec })[] }) {
  const hs = [
    ...records('removals').filter(r => r.groupId === g.id).map(r => ({ d: r.date, t: `${nameOf('students', r.studentId, 'fullname')} guruhdan chiqarildi (${r.reason || '—'})` })),
    ...sts.map(e => ({ d: e.joinedAt, t: `${e.student.fullname} guruhga qo'shildi` })),
  ].sort((a, b) => String(b.d).localeCompare(String(a.d)));
  if (!hs.length) return <Empty>Tarix bo'sh</Empty>;
  return <>{hs.map((h, i) => <div key={i} className="border-b border-line py-2"><span className="text-muted">{fdate(h.d)}</span>{` \u00a0 ${h.t}`}</div>)}</>;
}
