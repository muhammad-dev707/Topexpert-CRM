// Guruh sahifasi hisob-kitoblari: fan (A/B) tanlovi, davomat va baho yozuvlari (eski groupDetail ichidagi yordamchilar)
import { archive, save, store } from '@/shared/legacy';
import { groupSubjects, type Rec } from '../../../../lib/core';

export interface SubjOpt { v: string; x: Rec; L: string }

// Har fan (A/B ga bo'linsa — har guruhi) alohida variant: «18» yoki «23:A»
export const subjOpts = (gid: number): SubjOpt[] =>
  groupSubjects(gid).flatMap(x => (x.split ? ['A', 'B'] : ['']).map(L => ({ v: L ? `${x.courseId}:${L}` : String(x.courseId), x, L })));

const list = (col: string) => ((store.data as unknown as Record<string, Rec[]>)[col] || []);

// DAVOMAT FAN ICHIDA: har yozuv fanga (subjectId) bog'langan
export function attOps(gid: number, subjId: number | null, L: string) {
  const att = (sid: number, d: string) => list('attendance').find(a => a.groupId === gid && a.studentId === sid && a.date === d && a.subjectId === subjId);
  const grade = (sid: number, d: string) => list('grades').find(x => x.groupId === gid && x.studentId === sid && x.subjectId === subjId && x.date === d);
  // Davomat yozish: v = 'Keldi' | 'Sababli' | 'Kelmadi' | '' (tozalash); «Keldi» bo'lmasa shu kungi baho o'chiriladi
  const setAtt = async (sid: number, d: string, v: string) => {
    const a = att(sid, d);
    if (v !== 'Keldi') { const og = grade(sid, d); if (og) await archive('grades', og.id); }
    if (!v) { if (a) await archive('attendance', a.id); return; }
    if (a?.status === v) return;
    await save('attendance', { ...(a || { groupId: gid, studentId: sid, date: d, subjectId: subjId, sub: L || null }), status: v });
  };
  return { att, grade, setAtt };
}

export const records = list;
