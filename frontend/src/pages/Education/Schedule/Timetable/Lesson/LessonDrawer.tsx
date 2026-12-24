// Dars kartasi (o'ng panel): yaratish/tahrirlash, band xona va o'qituvchilar, jonli tekshiruv,
// bir kunlik almashtirish, o'zgarishlar tarixi, arxivlash (F-14, F-15, F-19)
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from '@/components/common/toast';
import { openDialog } from '@/components/common/Modal';
import { addD, BUSY_T, call, D, ddmm, DF, DS, gCode, lessonLabel, M, narrow, nextPara, curPara, overlap, paraOf, PER, reload, rName, SHOW_CONFLICTS, st, subj, tShort, toHM, toMin, wd, type Item, type Lesson } from '../model';
import { applyChange, draw, mutate, record, step } from '../actions';
import { btn, btnPlain, DrawerFrame, Ic, RAW } from '../components/ui';

// eski .btn.jx-arch: qizil matn, och qizil chegara (hover ham o'zgartirmaydi)
const ARCH = 'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-control border border-tt-bad-line bg-white px-3.5 py-2 font-[inherit] text-body text-bad print:hidden';
import { deleteBox } from '../components/dialogs';
import { HistTable } from '../Panels/HistoryPanel';
import { settingsPanel } from '../Panels/SettingsPanel';

type Pre = Partial<Pick<Lesson, 'start' | 'end' | 'days' | 'groupIds' | 'roomId' | 'teacherId'>>;
interface Base { subjectId: number | ''; teacherId: number | '' | null; roomId: number | ''; subgroup: string; studentCount: number | '' | null; start: string; end: string; days: number[]; groupIds: number[] }

// Yangi dars: joriy ko'rinishdan kun, para, xona/guruh oldindan to'ldiriladi
export function newLesson(pre: Pre = {}) {
  const p = (st.view === 'day' && narrow() && PER().find(x => x.number === st.mPara)) || curPara() || nextPara();
  const base: Pre = { start: p?.start_time || '08:30', end: p?.end_time || '09:50' };
  if (st.view === 'day') base.days = [wd(st.date)];
  else if (st.view === 'odd') base.days = [1, 3, 5];
  else if (st.view === 'even') base.days = [2, 4, 6];
  else { base.days = [Math.min(6, wd(D.today))]; if (st.wk.id) { if (st.wk.kind === 'room') base.roomId = +st.wk.id; if (st.wk.kind === 'teacher') base.teacherId = +st.wk.id; if (st.wk.kind === 'group') base.groupIds = [+st.wk.id]; } }
  openLesson(null, { ...base, ...pre });
}

export function openLesson(l: Lesson | null, pre: Pre | null = {}, inst: Item | null = null) {
  if (!D.perms.edit) return; // tahrirlash huquqi yo'q (masalan, o'qituvchi) — oyna ochilmaydi
  const base: Base = l ? { ...l } as unknown as Base : { subjectId: '', teacherId: '', roomId: '', subgroup: '', studentCount: '', start: '08:30', end: '09:50', days: [], groupIds: [], ...(pre || {}) } as Base;
  const title = l ? `${gCode(l)}-guruh, ${subj(l.subjectId)}${l.subgroup ? ' ' + l.subgroup : ''}` : 'Yangi dars';
  const subT = l ? (inst?.day ? `${DF[inst.day]}, ${paraOf(inst).number}-para · ${inst.start}–${inst.end}` : `${l.days.map(d => DS[d]).join(', ')} · ${l.start}–${l.end}`) : `${(base.days || []).map(d => DF[d]).join(', ')}${base.days?.length ? ', ' : ''}${paraOf(base).number}-para`;
  openDialog(close => <LessonForm l={l} base={base} inst={inst} title={title} sub={subT} close={close} />);
}

// eski .jx-form qoidalari
const LBL = 'mb-2.5 block text-field text-subtle';
const FIELD = 'mt-1 block w-full';
const GRID2 = 'grid grid-cols-2 gap-x-3.5 max-jx:grid-cols-1';
const GRID3 = 'grid grid-cols-3 gap-x-3 max-jx:grid-cols-1';
const SEC = 'mt-2.5 rounded-stat border border-line px-3 py-2';
const SUM = 'cursor-pointer font-semibold text-head';
const CHIP = 'rounded-tt7 border border-tt-chip-line bg-tt-chip px-2.25 py-0.75 text-field font-semibold text-head group-has-checked:border-primary group-has-checked:bg-primary group-has-checked:text-white';
const DCHIP = 'min-w-tt-dchip rounded-control border border-tt-chip-line bg-tt-chip px-2.5 py-1.25 text-center text-field font-semibold text-head group-has-checked:border-primary group-has-checked:bg-primary group-has-checked:text-white';
const NOTE = { bad: 'rounded-control bg-bad-l px-2.5 py-1.5 text-tt-bad-ink', warn: 'rounded-control bg-warn-l px-2.5 py-1.5 text-tt-amber-ink', ok: 'rounded-control bg-ok-l px-2.5 py-1.5 text-tt-ok-ink' };

interface Opt { id: number; text: string; busy: boolean; dis: boolean }
interface Snap { rooms: Opt[]; teachers: Opt[]; roomVal: string; teacherVal: string; cap: null | { key: string; name: string; nn: number; capacity: number } }
interface Check { invalid: string[]; conflicts: { code: string; message: string }[]; known: { code: string; message: string }[]; warnings: { code: string; message: string; link?: boolean }[] }

function LessonForm({ l, base, inst, title, sub, close }: { l: Lesson | null; base: Base; inst: Item | null; title: string; sub: string; close: () => void }) {
  const P = D.perms;
  const form = useRef<HTMLDivElement>(null);
  const ct = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [chk, setChk] = useState<Check | null>(null);
  const [okDis, setOkDis] = useState(false); const [okTitle, setOkTitle] = useState('');
  const dur = toMin(base.end) - toMin(base.start);
  const ovs = l ? D.overrides.filter(o => o.lesson_id === l.id).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const ovDate = (() => { if (!l) return ''; if (st.view === 'day' && l.days.includes(wd(st.date))) return st.date; let d = D.today; for (let i = 0; i < 14; i++, d = addD(d, 1)) if (l.days.includes(wd(d))) return d; return D.today; })();
  // yangi darsda guruh(lar) berilgan bo'lsa — o'quvchilar soni guruhlardan
  let sc0: string = base.studentCount == null ? '' : String(base.studentCount);
  if (!l && base.groupIds?.length && base.studentCount === '') { const n = base.groupIds.map(g => M.groups.get(g)?.student_count); if (n.every(x => x != null)) sc0 = String((n as number[]).reduce((a, b) => a + b, 0)); }

  const el = () => form.current!;
  const g = (n: string) => el().querySelector<HTMLInputElement & HTMLSelectElement>(`[name="${n}"]`)!;
  const read = () => {
    const days = [1, 2, 3, 4, 5, 6, 7].filter(d => g('d' + d).checked);
    return { groupIds: [...el().querySelectorAll<HTMLInputElement>('[data-groups] input:checked')].map(o => +o.value), subjectId: +g('subjectId').value || null, subgroup: g('subgroup').value, studentCount: g('studentCount').value === '' ? null : +g('studentCount').value, teacherId: +g('teacherId').value || null, roomId: +g('roomId').value || null, start: g('start').value, end: g('end').value, days };
  };
  // band xona va o'qituvchilarni belgilash (F-14) + serverda jonli tekshiruv
  const refresh = (setRoom?: string) => {
    const v = read(); const others = D.lessons.filter(x => !l || x.id !== l.id);
    const busyBy = (key: 'roomId' | 'teacherId') => { const s = new Map<number, Lesson>(); for (const o of others) if (o[key] && o.days.some(d => v.days.includes(d)) && overlap(o, v)) s.set(o[key]!, o); return s; };
    const br = busyBy('roomId'), bt = busyBy('teacherId');
    const rv = String((setRoom ?? (g('roomId').value || base.roomId)) ?? ''), tv = String((g('teacherId').value || base.teacherId) ?? '');
    const rooms = [...D.rooms].filter(r => r.is_active || r.id === base.roomId).sort((a, b) => a.name.localeCompare(b.name, 'uz', { numeric: true })).map(r => { const b = br.get(r.id); return { id: r.id, busy: !!b, dis: !!b && !(r.id === base.roomId && l), text: `${r.name} (${r.capacity ?? "sig'im ?"})${b ? ` — band: ${gCode(b)} ${b.start}–${b.end}` : ''}` }; });
    const teachers = D.teachers.filter(t => t.is_active || t.id === base.teacherId).map(t => { const b = bt.get(t.id); const dis = !!b && !(t.id === base.teacherId && l); return { id: t.id, busy: dis, dis, text: `${t.full_name}${b ? ` — band: ${gCode(b)} ${b.start}–${b.end}` : ''}` }; });
    // tanlangan qiymat ro'yxatda bo'lmasa — birinchi band (bo'sh) qator tanlanadi
    const roomVal = rooms.some(o => String(o.id) === rv) ? rv : '', teacherVal = teachers.some(o => String(o.id) === tv) ? tv : '';
    const rr = M.rooms.get(+roomVal); const nn = Number(g('studentCount').value);
    const over = rr && rr.capacity != null && nn > rr.capacity;
    setSnap(s => ({ rooms, teachers, roomVal, teacherVal, cap: over ? (s?.cap && s.cap.key === rr!.id + ':' + nn ? s.cap : { key: rr!.id + ':' + nn, name: rr!.name, nn, capacity: rr!.capacity! }) : null }));
    clearTimeout(ct.current); ct.current = setTimeout(async () => {
      if (!form.current) return;
      const r = await call('POST', '/api/lessons/check', { id: l?.id, lesson: read() }); if (!form.current || !r.ok) return;
      const j = r.j as Check; const blocked = j.invalid.length || j.conflicts.length; setOkDis(!!blocked); setOkTitle(j.conflicts.length ? "Bu vaqtda band — saqlab bo'lmaydi" : '');
      setChk(j);
    }, 250);
  };
  useLayoutEffect(() => { refresh(); return () => clearTimeout(ct.current); }, []);

  const onStart = () => { const s = g('start'), du = g('dur'), en = g('end'); en.value = toHM(Math.min(toMin(s.value) + (+du.value || 80), 24 * 60 - 5)); refresh(); };
  const onDur = () => { const s = g('start'), du = g('dur'), en = g('end'); if (+du.value >= 15) { en.value = toHM(Math.min(toMin(s.value) + +du.value, 24 * 60 - 5)); refresh(); } };
  const onEnd = () => { const s = g('start'), du = g('dur'), en = g('end'); du.value = String(toMin(en.value) - toMin(s.value)); refresh(); };
  const onGroups = () => { const c = g('studentCount'); if (!l && !g('subgroup').value) { const v = read(); const n = v.groupIds.map(x => M.groups.get(x)?.student_count).filter(x => x != null) as number[]; if (n.length === v.groupIds.length && n.length) c.value = String(n.reduce((a, b) => a + b, 0)); } };

  const onOk = async () => {
    const v = read(); if (!v) return false;
    if (!l) {
      const r = await mutate('POST', '/api/lessons', { lesson: v, action: 'create' }); if (!r) return false;
      record({ label: lessonLabel(r.lesson), undo: [step.archive(r.lesson.id, 'undo')], redo: [step.restore(r.lesson.id, 'redo')] });
      await reload(); draw(); toast("Dars qo'shildi"); return;
    }
    const changes: Record<string, unknown> = {}; for (const k of Object.keys(v) as (keyof typeof v)[]) if (JSON.stringify(v[k]) !== JSON.stringify(l[k as keyof Lesson])) changes[k] = v[k];
    if (!Object.keys(changes).length) return;
    const daysChanged = 'days' in changes;
    const ctxDays = daysChanged ? [] : inst?.day ? [inst.day] : inst?.shownDays || (st.view === 'day' ? [wd(st.date)] : []);
    return (await applyChange(l, changes, 'edit', ctxDays)) ? undefined : false;
  };
  const save = async () => { setOkDis(true); try { const r = await onOk(); if (r !== false) close(); } catch (e) { toast((e as Error).message, 'err'); } setOkDis(false); };
  const del = async () => {
    const a = await deleteBox(`${lessonLabel(l!)} (${l!.days.map(d => DS[d]).join(', ')} ${l!.start}–${l!.end}) arxivga o'tadi. Ctrl+Z bilan qaytarish mumkin.`);
    if (a.v !== 'ok') return;
    const r = await mutate('DELETE', `/api/lessons/${l!.id}?version=${l!.version}&action=archive`); if (!r) return;
    record({ label: lessonLabel(l!), undo: [step.restore(l!.id, 'undo')], redo: [step.archive(l!.id, 'redo')] });
    close(); await reload(); draw(); toast("Dars arxivga o'tdi");
  };
  const ovSave = async () => {
    const o = (k: string) => el().querySelector<HTMLInputElement & HTMLSelectElement>(`[data-o="${k}"]`)!;
    const chg = o('start').value !== l!.start || o('end').value !== l!.end;
    const body = { date: o('date').value, teacherId: o('teacherId').value || null, roomId: o('roomId').value || null, start: chg ? o('start').value : '', end: chg ? o('end').value : '', isCancelled: o('isCancelled').checked, reason: o('reason').value };
    const r = await mutate('POST', `/api/lessons/${l!.id}/overrides`, body); if (!r) return;
    close(); await reload(); draw(); toast('Bir martalik almashtirish saqlandi');
  };
  const ovDel = async (id: number) => { const r = await mutate('DELETE', `/api/lessons/${l!.id}/overrides/${id}`); if (!r) return; close(); await reload(); draw(); };

  const foot = <>
    {l && P.edit ? <button type="button" data-del className={ARCH} onClick={del}>Arxivlash</button> : null}
    <span className="flex-1" />
    <button type="button" data-close className={btn()} onClick={close}>Bekor qilish</button>
    <button type="button" data-ok className={btnPlain('primary')} disabled={okDis} title={okTitle || undefined} onClick={save}>Saqlash</button>
  </>;
  const opt = (list: [number | string, string][], empty: string) => <><option value="">{empty}</option>{list.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</>;
  return (
    <DrawerFrame title={title} label={title} sub={sub} close={close} foot={foot}>
      <div ref={form}>
        <div data-capwarn>{snap?.cap ? <CapWarn key={snap.cap.key} name={snap.cap.name} nn={snap.cap.nn} capacity={snap.cap.capacity} read={read} inst={inst} setRoom={id => refresh(id)} /> : null}</div>
        <div className="mb-1 text-field text-subtle">Guruh <small className="text-muted">(qo'shma dars uchun bir nechtasini tanlang)</small></div>
        <div data-groups className="mb-2.5 flex max-h-tt-gchips flex-wrap gap-1.25 overflow-auto rounded-control border border-input-line p-1.5" onChange={onGroups}>
          {D.groups.map(gr => (
            <label key={gr.id} className="group m-0 inline-flex cursor-pointer text-field text-subtle">
              <input type="checkbox" value={gr.id} defaultChecked={base.groupIds.includes(gr.id)} className="hidden" onChange={() => refresh()} />
              <span className={CHIP}>{gr.code}{gr.student_count != null ? <>{' '}<small className="font-medium text-muted group-has-checked:text-tt-indigo-l">{gr.student_count}</small></> : null}</span>
            </label>
          ))}
        </div>
        <div className={GRID2}>
          <label className={LBL}>Fan<select name="subjectId" className={FIELD} defaultValue={String(base.subjectId ?? '')} onChange={() => refresh()}>{opt(D.subjects.map(s => [s.id, s.name]), '— tanlang —')}</select></label>
          <label className={LBL}>Kichik guruh<select name="subgroup" className={FIELD} defaultValue={base.subgroup ?? ''} onChange={() => refresh()}>{opt([['A', 'A'], ['B', 'B']], "Bo'linmagan")}</select></label>
        </div>
        <label className={LBL}>O'qituvchi<select name="teacherId" className={FIELD} value={snap?.teacherVal ?? ''} onChange={() => refresh()}>
          {snap ? <><option value="">— biriktirilmagan —</option>{snap.teachers.map(o => <option key={o.id} value={o.id} disabled={o.dis} className={o.busy ? 'text-bad' : undefined}>{o.text}</option>)}</> : null}
        </select></label>
        <div className={GRID2}>
          <label className={LBL}>Xona<select name="roomId" className={FIELD} value={snap?.roomVal ?? ''} onChange={() => refresh()}>
            {snap ? <><option value="">— tanlang —</option>{snap.rooms.map(o => <option key={o.id} value={o.id} disabled={o.dis} className={o.busy ? 'text-bad' : undefined}>{o.text}</option>)}</> : null}
          </select></label>
          <label className={LBL}>O'quvchilar soni<input name="studentCount" type="number" min="0" className={FIELD} defaultValue={sc0} ref={n => { if (n && !n.dataset.b) { n.dataset.b = '1'; n.addEventListener('change', () => refresh()); } }} /></label>
        </div>
        <div className={GRID3}>
          <label className={LBL}>Boshlanish<input name="start" type="time" step="300" className={FIELD} defaultValue={base.start} ref={n => { if (n && !n.dataset.b) { n.dataset.b = '1'; n.addEventListener('change', onStart); } }} /></label>
          <label className={LBL}>Tugash<input name="end" type="time" step="300" className={FIELD} defaultValue={base.end} ref={n => { if (n && !n.dataset.b) { n.dataset.b = '1'; n.addEventListener('change', onEnd); } }} /></label>
          <label className={LBL}>Davomiyligi<span className="mt-1 flex items-center gap-1.5 text-muted"><input name="dur" type="number" min="15" max="300" step="5" className="w-full min-w-0" defaultValue={dur} onInput={onDur} ref={n => { if (n && !n.dataset.b) { n.dataset.b = '1'; n.addEventListener('change', () => refresh()); } }} /> daqiqa</span></label>
        </div>
        <div className="mb-1 text-field text-subtle">Hafta kunlari</div>
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map(d => (
            <label key={d} className="group m-0 inline-flex cursor-pointer text-field text-subtle">
              <input type="checkbox" name={'d' + d} defaultChecked={base.days.includes(d)} className="hidden" onChange={() => refresh()} /><span className={DCHIP}>{DS[d]}</span>
            </label>
          ))}
        </div>
        {l ? <p className="mx-0 mt-1.5 mb-0 text-muted">Holat: <b>{l.status}</b>{l.passed != null ? <>{" · o'tilgan darslar: "}<b>{l.passed}</b></> : null}{l.lcupId ? ` · LC-UP #${l.lcupId}` : ''}{l.reason ? ` · sabab: ${l.reason}` : ''}</p> : null}
        <div data-check className="my-2 flex flex-col gap-1 text-field">{chk ? <CheckBox j={chk} close={close} /> : null}</div>
        {l ? (
          <details className={SEC} open={!!inst?.override}>
            <summary className={SUM}>Faqat bir kunga almashtirish</summary>
            {ovs.length ? <ul className="my-2 pl-4.5 text-field">{ovs.map(o => (
              <li key={o.id} className="mb-1">{`${ddmm(o.date)} (${DS[wd(o.date)]}) — `}{o.is_cancelled ? <b>bekor qilingan</b> : [o.teacher_id ? tShort(o.teacher_id) : '', o.room_id ? rName(o.room_id) : '', o.start_time ? `${o.start_time}–${o.end_time}` : ''].filter(Boolean).join(', ')}{' · '}<i>{o.reason || ''}</i>{' '}{P.edit ? <button type="button" data-ovdel={o.id} className={btn('default', 'sm')} onClick={() => ovDel(o.id)}>O'chirish</button> : null}</li>
            ))}</ul> : <p className="text-muted">Almashtirish yo'q</p>}
            {P.edit ? <>
              <div className={GRID3}>
                <label className={LBL}>Sana<input type="date" data-o="date" className={FIELD} defaultValue={ovDate} /></label>
                <label className={LBL}>O'qituvchi<select data-o="teacherId" className={FIELD} defaultValue="">{opt(D.teachers.map(t => [t.id, t.full_name]), "— o'zgarmaydi —")}</select></label>
                <label className={LBL}>Xona<select data-o="roomId" className={FIELD} defaultValue="">{opt(D.rooms.filter(r => r.is_active).map(r => [r.id, r.name]), "— o'zgarmaydi —")}</select></label>
              </div>
              <div className={GRID3}>
                <label className={LBL}>Boshlanish<input type="time" step="300" data-o="start" className={FIELD} defaultValue={l.start} /></label>
                <label className={LBL}>Tugash<input type="time" step="300" data-o="end" className={FIELD} defaultValue={l.end} /></label>
                {/* eski .jx-form label qoidasi .jx-chk dan ustun: belgi butun qator bo'ylab, matn ostida */}
                <label className={`${LBL} mt-5.5 whitespace-nowrap`}><input type="checkbox" data-o="isCancelled" className={`${FIELD} h-4 p-0 accent-primary`} /> Dars bekor</label>
              </div>
              <label className={LBL}>Sabab<input data-o="reason" className={FIELD} placeholder="Masalan: o'qituvchi kasal" /></label>
              <button type="button" data-ovsave className={btn()} onClick={ovSave}>Almashtirishni saqlash</button>
            </> : null}
          </details>
        ) : null}
        {l && P.history ? <HistSec id={l.id} /> : null}
      </div>
    </DrawerFrame>
  );
}

// Sig'im ogohlantirishi va bo'sh xonalar ro'yxati (kalit o'zgarmaguncha saqlanadi)
function CapWarn({ name, nn, capacity, read, inst, setRoom }: { name: string; nn: number; capacity: number; read: () => { days: number[]; start: string; end: string; studentCount: number | null }; inst: Item | null; setRoom: (id: string) => void }) {
  const [free, setFree] = useState<ReactNode>(null);
  const showFree = async () => {
    const v = read(); const day = v.days[0] || inst?.day || wd(st.date);
    const r = await call('GET', `/api/rooms/free?day=${day}&start=${v.start}&end=${v.end}&seats=${v.studentCount || 0}`);
    if (!r.ok) { setFree(<span>{r.j.error || 'Xatolik'}</span>); return; }
    setFree(r.j.free.length ? r.j.free.map((x: { id: number; name: string; unknownCapacity?: boolean; capacity: number }) => (
      <button key={x.id} type="button" data-setroom={x.id} className={`${RAW} rounded-tt7 border border-tt-green-line bg-tt-green-bg px-2.25 py-1 text-field text-tt-ok-ink`} onClick={() => setRoom(String(x.id))}>{`${x.name} `}<small className="text-tt-olive">{x.unknownCapacity ? "sig'im ?" : x.capacity + " o'rin"}</small></button>
    )) : <span className="text-muted">Bu vaqtda sig'adigan bo'sh xona yo'q</span>);
  };
  return <>
    <div className="mb-2.5 flex items-center gap-2.5 rounded-stat border border-tt-amber-line bg-tt-amber-bg px-3 py-2.5 text-tt-amber-ink">
      <Ic n="warn" />
      <div><b className="block text-body">{`${name}ga ${nn - capacity} o'quvchi sig'maydi`}</b><small className="block text-small">{`Guruhda ${nn} o'quvchi, xonada ${capacity} o'rin bor`}</small></div>
      <button type="button" data-freebtn className={btn('default', 'sm', 'ml-auto bg-white')} onClick={showFree}>Bo'sh xonalarni ko'rish</button>
    </div>
    <div data-freel className={free ? 'mb-2.5 flex flex-wrap gap-1.5' : 'hidden'}>{free}</div>
  </>;
}

function CheckBox({ j, close }: { j: Check; close: () => void }) {
  const rows: ReactNode[] = [
    ...j.invalid.map((x, i) => <div key={'i' + i} className={NOTE.bad}>{x}</div>),
    ...j.conflicts.map((c, i) => <div key={'c' + i} className={NOTE.bad}><b>{`${BUSY_T[c.code] || c.code}:`}</b>{` ${c.message}`}</div>),
    ...(SHOW_CONFLICTS ? j.known : []).map((c, i) => <div key={'k' + i} className={NOTE.warn}><b>{c.code}</b>{` ${c.message} `}<small>(importdan qolgan, tekshirilsin)</small></div>),
    ...j.warnings.map((w, i) => <div key={'w' + i} className={NOTE.warn}><b>{w.code}</b>{` ${w.message}`}{w.link && D.perms.settings ? <>{' '}<a href="#" data-gosettings onClick={e => { e.preventDefault(); close(); settingsPanel(); }}>Sozlamalar</a></> : null}</div>),
  ];
  return <>{rows.length ? rows : <div className={NOTE.ok}>Ziddiyat yo'q</div>}</>;
}

function HistSec({ id }: { id: number }) {
  const [body, setBody] = useState<ReactNode>('Yuklanmoqda…'); const ld = useRef(false);
  return (
    <details data-hist className={SEC} onToggle={async e => { if (!(e.currentTarget as HTMLDetailsElement).open || ld.current) return; ld.current = true; const r = await call('GET', `/api/schedule/history?lesson=${id}&limit=50`); setBody(r.ok ? <HistTable rows={r.j} /> : r.j.error); }}>
      <summary className={SUM}>O'zgarishlar tarixi</summary>
      <div data-histbody className="text-muted">{body}</div>
    </details>
  );
}
