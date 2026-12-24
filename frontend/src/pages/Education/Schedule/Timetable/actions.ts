// Dars jadvali: o'zgartiruvchi so'rovlar (409 holatlari), Ctrl+Z / Ctrl+Shift+Z, sahifani qayta chizish
import { toast } from '@/components/common/toast';
import { call, D, DF, DS, lessonLabel, M, reload, type Lesson } from './model';
import { conflictBox, reasonBox, scopeBox } from './components/dialogs';

// ---- sahifani qayta chizish (eski draw(): butun ko'rinish qaytadan quriladi)
let redraw: (() => void) | null = null;
let rootEl: HTMLElement | null = null;
export const setPage = (fn: (() => void) | null, root: HTMLElement | null) => { redraw = fn; rootEl = root; };
export const getRoot = () => rootEl;
// Jadval sahifasi hozir ochiqmi
export const alive = () => !!rootEl && document.body.contains(rootEl) && /^#\/(timetable|schedule)($|[/?])/.test(location.hash || '#/');
export const draw = () => { if (alive()) redraw?.(); };

export const flags = { busy: false, dragging: false };

// O'zgartiruvchi so'rov: 409 holatlari shu yerda ishlanadi (sabab so'rash, eskirgan ma'lumot, ziddiyat)
export async function mutate(method: string, url: string, body: Record<string, unknown> = {}): Promise<any> {
  let r = await call(method, url, body);
  if (r.status === 409 && r.j.code === 'NEED_REASON') {
    const a = await reasonBox(r.j);
    if (a.v !== 'ok') return null;
    r = await call(method, url, { ...body, reason: a.val });
  }
  if (r.status === 409 && r.j.code === 'STALE') { toast(r.j.error, 'err'); await reload(); draw(); return null; }
  if (r.status === 409) { await conflictBox(r.j); draw(); return null; }
  if (!r.ok) { toast(r.j.error || 'Xatolik', 'err'); draw(); return null; }
  const w = (r.j.warnings || []).filter((x: { needReason?: boolean }) => !x.needReason);
  if (w.length) toast('Saqlandi. ' + w.map((x: { message: string }) => x.message).join(' · '));
  return r.j;
}

// ---- Ctrl+Z: har amal — qadamlar ro'yxati; qadam bajarilmasa to'xtaydi
type Step = () => Promise<unknown>;
interface Entry { label: string; undo: Step[]; redo: Step[] }
export const undoStack: Entry[] = [], redoStack: Entry[] = [];
const ver = (id: number) => M.les.get(id)?.version;
export const step = {
  patch: (id: number, changes: Record<string, unknown>, action: string, extra = {}): Step => () => mutate('PATCH', `/api/lessons/${id}`, { version: ver(id), action, changes, ...extra }),
  archive: (id: number, action: string): Step => () => mutate('DELETE', `/api/lessons/${id}?action=${action}`),
  restore: (id: number, action: string): Step => () => mutate('POST', `/api/lessons/${id}/restore`, { action }),
};
const pick = (l: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.map(k => [k, l[k]]));
async function runSteps(steps: Step[]) { for (const s of steps) { const r = await s(); if (!r) return false; await reload(); } return true; }
export async function history(dirUndo: boolean) {
  const from = dirUndo ? undoStack : redoStack, to = dirUndo ? redoStack : undoStack;
  const e = from.pop(); if (!e || flags.busy) { if (!e) toast(dirUndo ? "Bekor qiladigan amal yo'q" : "Qayta bajariladigan amal yo'q"); return; }
  flags.busy = true;
  try { const ok = await runSteps(dirUndo ? e.undo : e.redo); if (ok) { to.push(e); toast((dirUndo ? 'Bekor qilindi: ' : 'Qayta bajarildi: ') + e.label); } else from.push(e); } finally { flags.busy = false; draw(); }
}
export const record = (e: Entry) => { undoStack.push(e); if (undoStack.length > 50) undoStack.shift(); redoStack.length = 0; };

// Darsni o'zgartirish (surish, tortish, karta oynasi): «faqat shu kun / barcha kunlar» so'raladi
async function askScope(l: Lesson, ctxDays: number[]) {
  const days = ctxDays.filter(d => l.days.includes(d));
  if (l.days.length < 2 || !days.length) return { scope: 'all' } as Scope;
  const a = await scopeBox(lessonLabel(l), l.days.map(d => DS[d]).join(', '), days.map(d => ({ t: `Faqat ${DF[d]}`, v: 'd' + d })));
  if (!a.v) return null;
  return a.v === 'all' ? { scope: 'all' } as Scope : { scope: 'day', day: Number(a.v.slice(1)) } as Scope;
}
export interface Scope { scope: 'all' | 'day'; day?: number }
export async function applyChange(l: Lesson, changes: Record<string, unknown>, action: string, ctxDays: number[], scopeForced?: Scope) {
  const sc = scopeForced || await askScope(l, ctxDays); if (!sc) { draw(); return false; }
  const before = pick(l as unknown as Record<string, unknown>, Object.keys(changes).filter(k => k !== 'days' || sc.scope === 'all'));
  flags.busy = true;
  try {
    const r = await mutate('PATCH', `/api/lessons/${l.id}`, { version: l.version, action, changes, scope: sc.scope, day: sc.day });
    if (!r) return false;
    if (r.created) record({ label: lessonLabel(l), undo: [step.archive(r.created.id, 'undo'), step.patch(l.id, { days: l.days }, 'undo')], redo: [step.patch(l.id, { days: r.lesson.days }, 'redo'), step.restore(r.created.id, 'redo')] });
    else record({ label: lessonLabel(l), undo: [step.patch(l.id, before, 'undo')], redo: [step.patch(l.id, pick(r.lesson, Object.keys(before)), 'redo')] });
    await reload(); return true;
  } finally { flags.busy = false; draw(); }
}
