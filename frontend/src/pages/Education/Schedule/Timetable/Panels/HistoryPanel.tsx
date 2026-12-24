// O'zgarishlar tarixi: umumiy oyna va dars kartasidagi bo'lim uchun jadval
import type { ReactNode } from 'react';
import { toast } from '@/components/common/toast';
import { ACTIONS, call, DS, lessonLabel, M, rName, subj, tName, tShort } from '../model';
import { openModal, TBL, TH, TR } from '../components/ui';

export interface HistRow { created_at: string; user_name?: string; action: string; lesson_id?: number | null; old_value?: Record<string, any> | null; new_value?: Record<string, any> | null; reason?: string | null }

const NAMES: Record<string, string> = { start: 'boshlanish', end: 'tugash', roomId: 'xona', teacherId: "o'qituvchi", days: 'kunlar', subjectId: 'fan', groupIds: 'guruh', subgroup: 'kichik guruh', studentCount: "o'quvchilar" };
const val = (k: string, v: any): string => v == null ? '—' : k === 'roomId' ? rName(v) : k === 'teacherId' ? (tName(v) || '—') : k === 'subjectId' ? subj(v) : k === 'groupIds' ? v.map((g: number) => M.groups.get(g)?.code).join('-') : k === 'days' ? v.map((d: number) => DS[d]).join(', ') : String(v);
function diff(r: HistRow): ReactNode {
  const a = r.old_value || {}, b = r.new_value || {};
  if (r.action.startsWith('settings')) return JSON.stringify(b).slice(0, 120);
  if (r.action === 'override' || r.action === 'override_delete') { const o = b || a; return `${o.date} ${o.is_cancelled ? 'bekor' : [o.room_id && rName(o.room_id), o.teacher_id && tShort(o.teacher_id), o.start_time && `${o.start_time}–${o.end_time}`].filter(Boolean).join(', ')}`; }
  const ks = Object.keys(NAMES).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && (k in a || k in b));
  if (ks.length) return ks.map((k, i) => <span key={k}>{i ? '; ' : ''}{`${NAMES[k]}: ${val(k, a[k])} → `}<b>{val(k, b[k])}</b></span>);
  return r.action === 'create' ? `${val('groupIds', b.groupIds)} ${val('subjectId', b.subjectId)} ${b.start}–${b.end}` : '';
}
const when = (s: string) => { const d = new Date(String(s).replace(' ', 'T') + 'Z'); const t = new Date(d.getTime() + 5 * 3600e3).toISOString(); return `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 16)}`; };

const HTD = 'border-b border-row-line p-2.5 align-top text-field';
export function HistTable({ rows }: { rows: HistRow[] }) {
  if (!rows.length) return <p className="text-muted">Hali o'zgarish yo'q</p>;
  return (
    <table className={TBL}>
      <thead><tr>{['Vaqt', 'Kim', 'Amal', 'Dars', "O'zgarish", 'Sabab'].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => { const l = r.lesson_id != null ? M.les.get(r.lesson_id) : undefined; return (
        <tr key={i} className={TR}>
          <td className={HTD}>{when(r.created_at)}</td><td className={HTD}>{r.user_name || ''}</td>
          <td className={HTD}>{ACTIONS[r.action] || (r.action.startsWith('settings') ? 'Sozlama' : r.action)}</td>
          <td className={HTD}>{l ? lessonLabel(l) : r.lesson_id ? '#' + r.lesson_id : '—'}</td>
          <td className={HTD}>{diff(r)}</td><td className={HTD}>{r.reason || ''}</td>
        </tr>
      ); })}</tbody>
    </table>
  );
}

export async function historyPanel() {
  const r = await call('GET', '/api/schedule/history?limit=300'); if (!r.ok) return toast(r.j.error, 'err');
  openModal("O'zgarishlar tarixi", 'lg', () => <HistTable rows={r.j} />);
}
