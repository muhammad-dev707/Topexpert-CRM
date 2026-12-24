// Jadval sozlamalari (faqat administrator): xonalar, para vaqtlari, fanlar, o'qituvchilar, guruhlar, umumiy
import { useRef, useState, type ReactNode } from 'react';
import { toast } from '@/components/common/toast';
import { call, D, reload } from '../model';
import { draw, redoStack, undoStack } from '../actions';
import { btn, openModal, TBL, TD, TH, TR } from '../components/ui';
import { resetBox } from '../components/dialogs';
import { SEG, segBtn } from './ReportsPanel';

type Tab = 'rooms' | 'periods' | 'subjects' | 'teachers' | 'groups' | 'general';
const TABS: [Tab, string][] = [['rooms', 'Xonalar'], ['periods', 'Para vaqtlari'], ['subjects', 'Fanlar'], ['teachers', "O'qituvchilar"], ['groups', 'Guruhlar'], ['general', 'Umumiy']];
// eski .jx-set: matn maydonlari katak kengligida
const W = 'w-full';

export function settingsPanel() {
  openModal('Jadval sozlamalari', 'lg', close => <Settings close={close} />, false);
}

function Settings({ close }: { close: () => void }) {
  const [tab, setTab] = useState<Tab>('rooms'); const [ver, setVer] = useState(0);
  const render = () => setVer(v => v + 1);
  return (
    <>
      <div className={`${SEG} mb-3`}>{TABS.map(([v, t]) => <button key={v} type="button" data-st={v} className={segBtn(tab === v)} onClick={() => { setTab(v); render(); }}>{t}</button>)}</div>
      <div data-stbody><Body key={tab + ver} tab={tab} render={render} close={close} /></div>
    </>
  );
}

const save = async (url: string, method: string, body: unknown) => { const r = await call(method, url, body); if (!r.ok) { toast(r.j.error || 'Xatolik', 'err'); return false; } await reload(); draw(); toast('Saqlandi'); return true; };
const vals = (tr: Element) => Object.fromEntries([...tr.querySelectorAll<HTMLInputElement>('[data-k]')].map(i => [i.dataset.k, i.type === 'checkbox' ? i.checked : i.value]));
const Tbl = ({ head, children }: { head: ReactNode[]; children: ReactNode }) => (
  <table className={TBL}><thead><tr>{head.map((h, i) => <th key={i} className={TH}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>
);
const Td = ({ children }: { children?: ReactNode }) => <td className={TD}>{children}</td>;

function Body({ tab, render, close }: { tab: Tab; render: () => void; close: () => void }) {
  const B = useRef<HTMLDivElement>(null);
  const onSave = (path: string) => async (e: React.MouseEvent<HTMLButtonElement>) => { if (await save('/api/schedule/' + path, 'PUT', vals(e.currentTarget.closest('[data-row]')!))) render(); };
  const onAdd = (path: string) => async (e: React.MouseEvent<HTMLButtonElement>) => { if (await save('/api/schedule/' + path, 'POST', vals(e.currentTarget.closest('[data-row]')!))) render(); };
  const [prs, setPrs] = useState(() => D.periods.map((p, i) => ({ key: i, p: p as Partial<typeof p> | null })));
  const SAVE = (path: string) => <button type="button" data-save={path} className={btn('primary', 'sm')} onClick={onSave(path)}>Saqlash</button>;
  const ADD = (path: string) => <button type="button" data-add={path} className={btn('default', 'sm')} onClick={onAdd(path)}>Qo'shish</button>;

  const crmNote = ({ rooms: "Xonalar CRM → Sozlamalar → Xonalar dan olinadi. Nom va sig'imni o'sha yerda o'zgartiring.", teachers: "O'qituvchilar CRM → O'qituvchilar bo'limidan olinadi.", groups: "Guruhlar CRM → Guruhlar bo'limidan olinadi, o'quvchilar soni guruhdagi o'quvchilardan hisoblanadi." } as Record<string, string>)[tab];
  if (D.source === 'crm' && crmNote) {
    const rows: ReactNode[][] = tab === 'rooms' ? D.rooms.filter(r => r.is_active).map(r => [r.name, r.floor ?? '—', r.capacity ?? 'kiritilmagan']) : tab === 'teachers' ? D.teachers.filter(x => x.is_active).map(x => [x.full_name, x.phone || '—']) : D.groups.map(g => [g.code, g.student_count ?? '—']);
    const head = tab === 'rooms' ? ['Xona', 'Qavat', "Sig'im"] : tab === 'teachers' ? ['F.I.O.', 'Telefon'] : ['Guruh', "O'quvchilar"];
    return <div ref={B}><p className="text-muted">{crmNote}</p><Tbl head={head}>{rows.length ? rows.map((r, i) => <tr key={i} className={TR}>{r.map((c, k) => <Td key={k}>{c}</Td>)}</tr>) : <tr className={TR}><td colSpan={3} className={`${TD} text-muted`}>Bo'sh</td></tr>}</Tbl></div>;
  }
  if (tab === 'rooms') return (
    <Tbl head={['Nomi', 'Qavat', "Sig'im", 'Faol', '']}>
      {D.rooms.map(r => <tr key={r.id} data-row className={TR}><Td><input data-k="name" className={W} defaultValue={r.name} /></Td><Td><input data-k="floor" type="number" className="w-17.5" defaultValue={r.floor ?? ''} /></Td><Td><input data-k="capacity" type="number" min="1" className="w-22.5" defaultValue={r.capacity ?? ''} placeholder="noma'lum" /></Td><Td><input data-k="is_active" type="checkbox" defaultChecked={!!r.is_active} /></Td><Td>{SAVE(`rooms/${r.id}`)}</Td></tr>)}
      <tr data-row className={TR}><Td><input data-k="name" className={W} placeholder="Yangi xona" /></Td><Td><input data-k="floor" type="number" className="w-17.5" /></Td><Td><input data-k="capacity" type="number" min="1" className="w-22.5" /></Td><Td><input data-k="is_active" type="checkbox" defaultChecked /></Td><Td>{ADD('rooms')}</Td></tr>
    </Tbl>
  );
  if (tab === 'subjects') return (
    <Tbl head={['Fan', 'Rang', '']}>
      {D.subjects.map(s => <tr key={s.id} data-row className={TR}><Td><input data-k="name" className={W} defaultValue={s.name} /></Td><Td><input data-k="color" type="color" defaultValue={s.color || '#5272be'} /></Td><Td>{SAVE(`subjects/${s.id}`)}</Td></tr>)}
      <tr data-row className={TR}><Td><input data-k="name" className={W} placeholder="Yangi fan" /></Td><Td><input data-k="color" type="color" defaultValue="#5272be" /></Td><Td>{ADD('subjects')}</Td></tr>
    </Tbl>
  );
  if (tab === 'teachers') return <>
    <p className="text-muted">O'qituvchi CRM'dagi hisobiga F.I.O. bo'yicha avtomatik bog'lanadi. Mos kelmasa — «CRM hisobi» ustunida ID kiriting.</p>
    <Tbl head={['F.I.O.', 'Telefon', 'Faol', 'CRM hisobi (ID)', '']}>
      {D.teachers.map(t => <tr key={t.id} data-row className={TR}><Td><input data-k="full_name" className={W} defaultValue={t.full_name} /></Td><Td><input data-k="phone" className="w-35" defaultValue={t.phone || ''} /></Td><Td><input data-k="is_active" type="checkbox" defaultChecked={!!t.is_active} /></Td><Td><input data-k="crm_teacher_id" type="number" className="w-22.5" defaultValue={t.crm_teacher_id ?? ''} /></Td><Td>{SAVE(`teachers/${t.id}`)}</Td></tr>)}
      <tr data-row className={TR}><Td><input data-k="full_name" className={W} placeholder="Yangi o'qituvchi" /></Td><Td><input data-k="phone" className="w-35" /></Td><Td><input data-k="is_active" type="checkbox" defaultChecked /></Td><Td><input data-k="crm_teacher_id" type="number" className="w-22.5" /></Td><Td>{ADD('teachers')}</Td></tr>
    </Tbl>
  </>;
  if (tab === 'groups') {
    const shift = (v?: number | null) => <select data-k="shift" defaultValue={v === 1 || v === 2 ? String(v) : ''}><option value="">—</option><option value="1">1</option><option value="2">2</option></select>;
    return (
      <Tbl head={['Guruh', 'Kurs', 'Smena', "O'quvchilar", '']}>
        {D.groups.map(g => <tr key={g.id} data-row className={TR}><Td><input data-k="code" className="w-22.5" defaultValue={g.code} /></Td><Td><input data-k="course" type="number" className="w-17.5" defaultValue={g.course ?? ''} /></Td><Td>{shift(g.shift)}</Td><Td><input data-k="student_count" type="number" className="w-20" defaultValue={g.student_count ?? ''} /></Td><Td>{SAVE(`groups/${g.id}`)}</Td></tr>)}
        <tr data-row className={TR}><Td><input data-k="code" className="w-22.5" placeholder="Yangi" /></Td><Td><input data-k="course" type="number" className="w-17.5" /></Td><Td>{shift()}</Td><Td><input data-k="student_count" type="number" className="w-20" /></Td><Td>{ADD('groups')}</Td></tr>
      </Tbl>
    );
  }
  if (tab === 'periods') {
    const psave = async () => { const periods = [...B.current!.querySelectorAll('[data-p]')].map(vals); if (await save('/api/schedule/periods', 'PUT', { periods })) render(); };
    const padd = () => setPrs(a => [...a, { key: Date.now(), p: { shift: 2, number: a.length + 1 } }]);
    return (
      <div ref={B} className="contents">
        <p className="text-muted">Para vaqtlari Z-06 tekshiruvida va jadval chetidagi belgilarda ishlatiladi.</p>
        <table data-periods className={TBL}><thead><tr>{['Smena', 'Para', 'Boshlanish', 'Tugash', ''].map((h, i) => <th key={i} className={TH}>{h}</th>)}</tr></thead><tbody>
          {prs.map(({ key, p }) => (
            <tr key={key} data-p className={TR}>
              <Td><select data-k="shift" defaultValue={String(p?.shift === 2 ? 2 : 1)}><option value="1">1</option><option value="2">2</option></select></Td>
              <Td><input data-k="number" type="number" className="w-15" defaultValue={p?.number} /></Td>
              <Td><input data-k="start_time" type="time" className={W} defaultValue={p?.start_time} /></Td>
              <Td><input data-k="end_time" type="time" className={W} defaultValue={p?.end_time} /></Td>
              <Td><button type="button" data-prm className={btn('default', 'sm')} onClick={() => setPrs(a => a.filter(x => x.key !== key))}>✕</button></Td>
            </tr>
          ))}
        </tbody></table>
        <button type="button" data-padd className={btn()} onClick={padd}>+ Para</button>{' '}<button type="button" data-psave className={btn('primary')} onClick={psave}>Saqlash</button>
      </div>
    );
  }
  // umumiy
  const gsave = async () => { const body = Object.fromEntries([...B.current!.querySelectorAll<HTMLInputElement>('[data-g]')].map(i => [i.dataset.g, i.value])); if (await save('/api/schedule/settings', 'PUT', body)) render(); };
  const reset = async () => {
    const a = await resetBox(D.lessons.length);
    if (a.v !== 'ok') return;
    if (String(a.val || '').trim().toUpperCase() !== 'TOZALASH') return toast("TOZALASH so'zi noto'g'ri yozildi", 'err');
    const r = await call('POST', '/api/schedule/reset', { confirm: 'TOZALASH' });
    if (!r.ok) return toast(r.j.error || 'Xatolik', 'err');
    undoStack.length = 0; redoStack.length = 0;
    close(); await reload(); draw(); toast(`Jadval tozalandi: ${r.j.before.lessons} dars o'chirildi, CRM'dan ${r.j.after.rooms} ta xona olindi`);
  };
  return (
    <div ref={B} className="contents">
      <div>
        <label>O'quv yili boshlanishi<input type="date" data-g="term_start" defaultValue={D.settings.term_start || ''} /><small className="text-muted">«O'tilgan darslar soni» shu sanadan sanaladi</small></label>
        <label>Semestr tugashi<input type="date" data-g="term_end" defaultValue={D.settings.term_end || ''} /><small className="text-muted">«Semestr» ko'rinishi shu oraliqni ko'rsatadi</small></label>
        <label>Ish kuni boshlanishi<input type="time" data-g="work_start" defaultValue={D.settings.work_start} /></label>
        <label>Ish kuni tugashi<input type="time" data-g="work_end" defaultValue={D.settings.work_end} /></label>
      </div>
      <button type="button" data-gsave className={btn('primary')} onClick={gsave}>Saqlash</button>
      <div className="mt-5.5 rounded-stat border border-tt-bad-line bg-tt-bad-bg2 px-3.5 py-3">
        <h4 className="mx-0 mt-0 mb-1.5 text-bad">Jadvalni to'liq tozalash</h4>
        <p className="text-muted">Barcha darslar, bir martalik almashtirishlar hamda LC-UP'dan kelgan xona, zal, o'qituvchi va guruhlar o'chiriladi. Shundan keyin xona, o'qituvchi, guruh va fanlar <b>CRM'dan</b> olinadi (Sozlamalar → Xonalar va h.k.). O'zgarishlar tarixi saqlanadi. Kunlik zaxira nusxadan qaytarish mumkin.</p>
        {D.source === 'crm' ? <p className="rounded-control bg-ok-l px-2.5 py-1.5 text-tt-ok-ink">Jadval CRM rejimida: xona, o'qituvchi, guruh va fanlar CRM'dan olinmoqda.</p> : null}
        <button type="button" data-reset className={btn('danger')} onClick={reset}>Jadvalni to'liq tozalash</button>
      </div>
    </div>
  );
}
