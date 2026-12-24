// Xodimlar davomati: xodimlar va o'qituvchilar — kelgan/ketgan vaqt, ishlagan vaqt, kechikish (kunlik / haftalik / oylik)
import { useState, type MouseEvent } from 'react';
import { archive, save, store } from '@/services/store';
import { fdate, todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { exportCsv, sum } from '@/utils/format';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type Column } from '@/components/common/DataTable';
import { controlClass, Filters } from '@/components/common/form/controls';
import { KpiGrid, KpiTile } from '@/components/common/KpiTile';
import { confirmDialog, Modal, openDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { openFormDialog } from './FormDialog';
import { attOf, durTxt, lateMin, recsOf, staffPeople, toMin, workedMin, workTimes, type StaffPerson, type WorkerAtt } from './workTime';

type View = 'day' | 'week' | 'month';
type Col<T> = Column<T> & { csv: (r: T) => unknown };
type DayRow = StaffPerson & { a?: WorkerAtt };
type SumRow = StaffPerson & { days: number; lateDays: number; lateTotal: number; worked: number; noLeft: number; cameAvg: number | null };

const nowHM = () => new Date().toTimeString().slice(0, 5);
const monday = (d: string) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10) === d ? d : new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const addD = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const hm = (m: number | null) => (m == null ? '—' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
const kindText = (p: StaffPerson) => (p.kind === 'teacher' ? "O'qituvchi" : 'Xodim');
const KindBadge = ({ p }: { p: StaffPerson }) => (p.kind === 'teacher' ? <Badge tone="info">O'qituvchi</Badge> : <Badge>Xodim</Badge>);
const LateBadge = ({ m }: { m: number }) => (m ? <Badge tone="bad">{`${durTxt(m)} kech`}</Badge> : <Badge tone="ok">O'z vaqtida</Badge>);
const Person = ({ r, link }: { r: StaffPerson; link?: (e: MouseEvent) => void }) => (
  <>
    {link ? <a href="#" onClick={link}><b>{r.fullname}</b></a> : <b>{r.fullname}</b>}
    <br />
    <small className="text-muted">{r.role || ''}</small>
  </>
);
// Kunlik/Haftalik/Oylik tugmalari (eski .seg button.btn.sm)
const segClass = (on: boolean) =>
  `inline-flex cursor-pointer items-center gap-1.5 rounded-control border px-2.25 py-1 font-[inherit] text-small whitespace-nowrap hover:border-primary ${
    on ? 'border-primary bg-primary text-white hover:bg-primary-d' : 'border-seg-line bg-seg-bg text-primary'
  }`;

// Bir xodimning davr bo'yicha kunlari
function openDetail(p: StaffPerson, from: string, to: string) {
  const rs = recsOf(p, from, to);
  const cols: Column<WorkerAtt>[] = [
    { label: 'Sana', render: a => fdate(a.date) },
    { label: 'Keldi', render: a => a.came || '—' },
    { label: 'Ketdi', render: a => a.left || '—' },
    { label: 'Ishlagan vaqt', render: a => durTxt(workedMin(a)) },
    { label: 'Holati', render: a => <LateBadge m={lateMin(a)} /> },
  ];
  openDialog(close => (
    <Modal title={`${p.fullname} — ${fdate(from)} … ${fdate(to)}`} size="lg" footer={false} onClose={close}>
      <DataTable id="wad" cols={cols} rows={rs} perPage={40} empty="Bu davrda kelmagan" rowKey={a => a.id} />
    </Modal>
  ));
}

export function WorkerAttendancePage() {
  const refresh = useRefresh();
  const t = todayISO();
  const [st, setSt] = useState({ view: 'day' as View, date: t, week: t, month: t.slice(0, 7), who: '', q: '' });
  const set = (x: Partial<typeof st>) => setSt({ ...st, ...x });

  const range = (): [string, string] => {
    if (st.view === 'day') return [st.date, st.date];
    if (st.view === 'week') { const m = monday(st.week); return [m, addD(m, 6)]; }
    const [y, mo] = st.month.split('-').map(Number);
    return [st.month + '-01', `${st.month}-${String(new Date(y, mo, 0).getDate()).padStart(2, '0')}`];
  };
  const [from, to] = range();
  const W = workTimes();
  const isToday = st.view === 'day' && st.date === t;
  const ps = staffPeople().filter(p => (!st.who || p.kind === st.who) && (!st.q || p.fullname.toLowerCase().includes(st.q.toLowerCase())));

  // Vaqtni qo'lda kiritish / tahrirlash
  const editTime = (p: StaffPerson, date: string) => {
    const a = attOf(p, date);
    openFormDialog({
      title: `${p.fullname} — ${fdate(date)}`,
      fields: [{ key: 'came', label: 'Kelgan vaqti', type: 'time', required: true }, { key: 'left', label: 'Ketgan vaqti', type: 'time' }],
      rec: (a || { came: workTimes().start }) as Record<string, unknown>,
      onSubmit: async d => {
        if (d.left && d.left <= d.came) throw new Error("Ketgan vaqti kelgan vaqtidan keyin bo'lishi kerak");
        await save('workerAttendance', { ...(a || { date, ...(p.kind === 'teacher' ? { teacherId: p.id } : { workerId: p.id }) }), came: d.came, left: d.left || '' });
        toast('Saqlandi', 'ok');
        refresh();
      },
    });
  };
  const editWorkTimes = () =>
    openFormDialog({
      title: 'Ish vaqti',
      fields: [{ key: 'workStart', label: 'Ish boshlanishi (shundan keyin kelsa — kechikish)', type: 'time', required: true }, { key: 'workEnd', label: 'Ish tugashi', type: 'time', required: true }],
      rec: { workStart: W.start, workEnd: W.end },
      onSubmit: async d => {
        if (d.workEnd <= d.workStart) throw new Error("Tugash vaqti boshlanishdan keyin bo'lsin");
        await save('settings', { ...((store.data.settings || [])[0] || {}), ...d });
        toast('Saqlandi', 'ok');
        refresh();
      },
    });
  const markIn = async (p: StaffPerson) => {
    if (attOf(p, t)) return refresh();
    await save('workerAttendance', { ...(p.kind === 'teacher' ? { teacherId: p.id } : { workerId: p.id }), date: t, came: nowHM(), left: '' });
    refresh();
  };
  const markOut = async (p: StaffPerson) => { const a = attOf(p, t); if (a) await save('workerAttendance', { ...a, left: nowHM() }); refresh(); };
  const reset = (p: StaffPerson) =>
    confirmDialog("Shu kungi davomat belgisi o'chiriladi", async () => { const a = attOf(p, st.date); if (a) await archive('workerAttendance', a.id); refresh(); }, "O'chirish");
  const detail = (p: StaffPerson) => (e: MouseEvent) => { e.preventDefault(); openDetail(p, from, to); };

  let table, summary;
  if (st.view === 'day') {
    const rows: DayRow[] = ps.map(p => ({ ...p, a: attOf(p, st.date) }));
    const came = rows.filter(r => r.a), late = came.filter(r => lateMin(r.a));
    const cols: Col<DayRow>[] = [
      { label: 'T/r', render: (_, i) => i, csv: () => '' },
      { label: 'F.I.Sh', sort: r => r.fullname, render: r => <Person r={r} />, csv: r => r.fullname },
      { label: 'Turi', render: r => <KindBadge p={r} />, csv: kindText },
      {
        label: 'Keldi',
        sort: r => r.a?.came || '99',
        render: r => (r.a ? <b>{r.a.came}</b> : isToday ? <Button size="sm" variant="primary" onClick={() => markIn(r)}>Keldi</Button> : <Badge tone="warn">Kelmagan</Badge>),
        csv: r => r.a?.came || 'Kelmagan',
      },
      { label: 'Ketdi', render: r => (r.a?.left ? <b>{r.a.left}</b> : r.a && isToday ? <Button size="sm" onClick={() => markOut(r)}>Ketdi</Button> : '—'), csv: r => r.a?.left || '' },
      { label: 'Ishlagan vaqt', sort: r => workedMin(r.a) || 0, render: r => durTxt(workedMin(r.a)), csv: r => durTxt(workedMin(r.a)) },
      { label: 'Kechikish', sort: r => lateMin(r.a), render: r => (r.a ? <LateBadge m={lateMin(r.a)} /> : '—'), csv: r => (r.a ? lateMin(r.a) + ' daq' : '') },
      {
        label: '',
        render: r => (
          <>
            <Button size="sm" icon="edit" title="Vaqtni qo'lda kiritish / tahrirlash" onClick={() => editTime(r, st.date)} />
            {r.a && <>{' '}<Button size="sm" icon="x" title="Belgini o'chirish" onClick={() => reset(r)} /></>}
          </>
        ),
        csv: () => '',
      },
    ];
    summary = (
      <KpiGrid className="mb-3">
        {([['Jami', rows.length], ['Kelgan', came.length], ['Kelmagan', rows.length - came.length], ['Kech qolgan', late.length], ['Hali ketmagan', came.filter(r => !r.a!.left).length]] as const).map(([l, v]) => <KpiTile key={l} label={l} value={v} />)}
      </KpiGrid>
    );
    table = { cols, rows, doExport: () => exportCsv(`xodimlar-davomati-${from}_${to}`, cols.filter(c => c.label && c.label !== 'T/r'), rows) };
  } else {
    const rows: SumRow[] = ps.map(p => {
      const rs = recsOf(p, from, to);
      const lates = rs.map(a => lateMin(a)).filter(Boolean);
      const worked = rs.map(workedMin).filter((x): x is number => x != null);
      const cameAvg = rs.length ? Math.round(rs.reduce((s, a) => s + (toMin(a.came) || 0), 0) / rs.length) : null;
      return { ...p, days: rs.length, lateDays: lates.length, lateTotal: lates.reduce((s, x) => s + x, 0), worked: worked.reduce((s, x) => s + x, 0), noLeft: rs.filter(a => !a.left).length, cameAvg };
    });
    const cols: Col<SumRow>[] = [
      { label: 'T/r', render: (_, i) => i, csv: () => '' },
      { label: 'F.I.Sh', sort: r => r.fullname, render: r => <Person r={r} link={detail(r)} />, csv: r => r.fullname },
      { label: 'Turi', render: r => <KindBadge p={r} />, csv: kindText },
      { label: 'Kelgan kunlar', num: true, sort: r => r.days, render: r => r.days, csv: r => r.days },
      { label: "O'rtacha kelish", render: r => hm(r.cameAvg), csv: r => hm(r.cameAvg) },
      { label: 'Kech qolgan kunlar', num: true, sort: r => r.lateDays, render: r => (r.lateDays ? <span className="text-bad"><b>{r.lateDays}</b></span> : '0'), csv: r => r.lateDays },
      { label: 'Jami kechikish', sort: r => r.lateTotal, render: r => (r.lateTotal ? durTxt(r.lateTotal) : '—'), csv: r => r.lateTotal + ' daq' },
      { label: 'Jami ishlagan vaqt', sort: r => r.worked, render: r => durTxt(r.worked), csv: r => durTxt(r.worked) },
      { label: 'Ketish belgilanmagan', num: true, render: r => r.noLeft || '0', csv: r => r.noLeft },
      { label: '', render: r => <Button size="sm" onClick={detail(r)}>Kunlar bo'yicha</Button>, csv: () => '' },
    ];
    const items: [string, string | number][] = [['Kelish (jami kun)', sum(rows, r => r.days)], ['Kechikishlar', sum(rows, r => r.lateDays)], ['Jami kechikish', durTxt(sum(rows, r => r.lateTotal))], ['Jami ishlangan', durTxt(sum(rows, r => r.worked))]];
    summary = <KpiGrid className="mb-3">{items.map(([l, v]) => <KpiTile key={l} label={l} value={v} small={String(v).length > 8} />)}</KpiGrid>;
    table = { cols, rows, doExport: () => exportCsv(`xodimlar-davomati-${from}_${to}`, cols.filter(c => c.label && c.label !== 'T/r'), rows) };
  }

  const inp = `${controlClass} min-w-filter`;
  return (
    <>
      <PageHead title="Xodimlar davomati">
        <span className="text-muted">Ish vaqti: <b>{`${W.start} — ${W.end}`}</b></span>
        <Button icon="clock" onClick={editWorkTimes}>Ish vaqti</Button>
        <Button icon="download" onClick={table.doExport}>Eksport</Button>
      </PageHead>
      <Card>
        <Filters>
          <div className="inline-flex flex-wrap gap-1.5">
            {([['day', 'Kunlik'], ['week', 'Haftalik'], ['month', 'Oylik']] as const).map(([v, l]) => (
              <button key={v} type="button" className={segClass(st.view === v)} onClick={() => set({ view: v })}>{l}</button>
            ))}
          </div>
          {st.view === 'day' && <input type="date" className={inp} value={st.date} onChange={e => set({ date: e.target.value || t })} />}
          {st.view === 'week' && (
            <>
              <input type="date" className={inp} value={st.week} title="Haftadagi istalgan kun" onChange={e => set({ week: e.target.value || t })} />
              <span className="text-muted">{`${fdate(from)} — ${fdate(to)}`}</span>
            </>
          )}
          {st.view === 'month' && <input type="month" className={inp} value={st.month} onChange={e => set({ month: e.target.value || t.slice(0, 7) })} />}
          <select className={inp} value={st.who} onChange={e => set({ who: e.target.value })}>
            <option value="">Xodimlar va o'qituvchilar</option>
            <option value="worker">Faqat xodimlar</option>
            <option value="teacher">Faqat o'qituvchilar</option>
          </select>
          <input className={inp} placeholder="F.I.Sh bo'yicha" value={st.q} onChange={e => set({ q: e.target.value })} />
        </Filters>
        {summary}
        {st.view === 'day'
          ? <DataTable id="waday" cols={table.cols as Col<DayRow>[]} rows={table.rows as DayRow[]} perPage={50} empty="Xodim topilmadi" rowKey={r => r.key} />
          : <DataTable id={'wa' + st.view} cols={table.cols as Col<SumRow>[]} rows={table.rows as SumRow[]} perPage={50} empty="Xodim topilmadi" rowKey={r => r.key} />}
      </Card>
    </>
  );
}
