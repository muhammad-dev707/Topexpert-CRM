// O'qituvchi bildirishnomalari: bazadan hisoblanadigan eslatmalar (davomat qilinmagan, baho kiritilmagan,
// ko'p dars qoldirgan o'quvchi). O'qilganlari shu brauzerda eslab qolinadi.
import { store } from '@/services/store';
import { addDays, DAY_FULL, dayMonth, groupCode, myGroups, today, weekday, type Rec } from './teacher.logic';

export type Kind = 'lesson' | 'grade' | 'student' | 'task';
export interface Note { id: string; kind: Kind; title: string; sub: string; date: string; href: string }

const KEY = 'tn-read';
const readSet = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); } };
export const isRead = (id: string) => readSet().has(id);
export function markRead(ids: string[]) {
  const s = readSet(); ids.forEach(i => s.add(i));
  localStorage.setItem(KEY, JSON.stringify([...s].slice(-500)));
}

const list = (c: string) => ((store.data as unknown as Record<string, Rec[]>)[c] || []);

export function teacherNotes(): Note[] {
  const out: Note[] = [];
  const t = today(), wd = DAY_FULL[weekday(t)];
  const groups = myGroups();
  for (const g of groups) {
    const att = list('attendance').filter(a => a.groupId === g.id);
    // bugun dars kuni, davomat yo'q
    if ((g.days || []).includes(wd) && !att.some(a => a.date === t))
      out.push({ id: `att:${g.id}:${t}`, kind: 'lesson', title: `${groupCode(g.id)} davomati hali belgilanmagan`, sub: `Bugun, ${dayMonth(t)}`, date: t, href: `#/teacher/journal/${g.id}` });
    // oxirgi 7 kun: davomat bor, kelganlar bor, lekin birorta ham baho yo'q
    const dates = [...new Set(att.filter(a => a.date >= addDays(t, -7) && a.date < t && a.status === 'Keldi').map(a => a.date))];
    for (const d of dates) {
      if (!list('grades').some(x => x.groupId === g.id && x.date === d))
        out.push({ id: `gr:${g.id}:${d}`, kind: 'grade', title: `${groupCode(g.id)} uchun baho kiritilmagan`, sub: dayMonth(d), date: d, href: `#/teacher/journal/${g.id}` });
    }
  }
  // oxirgi 30 kunda 3 va undan ko'p sababsiz qoldirgan o'quvchilar
  const from = addDays(t, -30);
  const cnt = new Map<string, number>();
  for (const a of list('attendance')) if (a.status === 'Kelmadi' && a.date >= from) cnt.set(`${a.groupId}:${a.studentId}`, (cnt.get(`${a.groupId}:${a.studentId}`) || 0) + 1);
  for (const [k, n] of cnt) {
    if (n < 3) continue;
    const [gid, sid] = k.split(':').map(Number);
    const s = list('students').find(x => x.id === sid); if (!s) continue;
    out.push({ id: `st:${k}:${n}`, kind: 'student', title: `${s.fullname} ${n} marta dars qoldirdi`, sub: `${groupCode(gid)}, oxirgi 30 kun`, date: t, href: `#/teacher/student/${sid}` });
  }
  // rahbariyatdan yangi (hali qabul qilinmagan) yoki muddati o'tgan vazifalar
  const uid = store.user?.id;
  for (const k of list('tasks')) {
    if (Number(k.teacherId) !== Number(uid) || k.done || k.status === 'done') continue;
    const late = k.due && k.due < t;
    if (k.status === 'accepted' && !late) continue;
    out.push({ id: `task:${k.id}:${late ? 'late' : 'new'}`, kind: 'task', title: late ? `Vazifa muddati o'tdi: ${k.title}` : `Yangi vazifa: ${k.title}`, sub: k.due ? `Muddat: ${dayMonth(k.due)}` : 'Rahbariyatdan', date: String(k.createdAt || t).slice(0, 10), href: '#/teacher' });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export const unreadCount = () => teacherNotes().filter(n => !isRead(n.id)).length;
