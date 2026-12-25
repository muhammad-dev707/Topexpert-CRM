// «O'qituvchilar oyligi (avtomatik)» tabi: oy bo'yicha hisob natijalari, filtrlar, hisoblash / tasdiqlash, hisobot va to'lash
import { useState, type ReactNode } from 'react';
import { money, todayISO } from '@/utils/formatters';
import { op, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { exportCsv } from '@/utils/format';
import { salaryModal } from '@/pages/Finance/Salaries/modals';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { formModal } from '@/components/common/form/FormModal';
import { Modal, openDialog } from '@/components/common/Modal';
import { kpiBox, KpiGrid, kpiTop, kpiVal } from '../../components/Kpi';
import { adjOf, dt, join, monthLabel, payrollHTML, printReport, QUAL, teacherRows, unitCSVCols, unitTariffs, type Payroll, type PayrollUnit, type TeacherRow } from '../payroll.logic';
import { teacherReport } from './TeacherReport';

// Filtrlar sahifalar orasida eslab qolinadi (eski modul darajasidagi holat kabi)
const st = { month: '', teacher: '', group: '', course: '' };
type Key = keyof typeof st;

const Kp = ({ l, v }: { l: string; v: ReactNode }) => (
  <div className={kpiBox}>
    <div className={kpiTop}>{l}</div>
    <div className={`${kpiVal} text-kpi`}>{v}</div>
  </div>
);

const td = 'border-b border-row-line p-2.5 align-middle';

export function PayrollPanel({ redraw }: { redraw: () => void }) {
  // «Hisoblash» bosilgach — natija kelguncha tugma o'chiq
  const [busy, setBusy] = useState(false);
  if (!st.month) st.month = todayISO().slice(0, 7);
  const p = ((store.data.payrolls || []) as Payroll[]).find(x => x.month === st.month);
  let units: PayrollUnit[] = p ? p.units : [];
  if (st.teacher) units = units.filter(u => String(u.teacherId || 0) === st.teacher);
  if (st.group) units = units.filter(u => String(u.groupId) === st.group);
  if (st.course) units = units.filter(u => String(u.courseId) === st.course);
  const trs = teacherRows(units);
  const uniq = (f: (u: PayrollUnit) => [unknown, unknown]) =>
    [...new Map((p?.units || []).map(u => f(u))).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]))).map(([value, label]) => ({ value: value as string, label: label as string }));
  const approved = p?.status === 'approved';
  const tot = units.reduce((s, u) => s + u.amount, 0);
  const adj = (r: TeacherRow) => adjOf(p, r);
  const lateTot = trs.reduce((s, r) => s + adj(r).lateFine, 0);
  const extraTot = trs.reduce((s, r) => s + adj(r).extra, 0);
  const netTot = trs.reduce((s, r) => s + adj(r).net, 0);
  const rule = p?.lateRule || { penalty: Number(((store.data.settings || [])[0] as Record<string, unknown> | undefined)?.latePenalty ?? 20000), grace: Number(((store.data.settings || [])[0] as Record<string, unknown> | undefined)?.lateGrace ?? 5) };
  const editRule = () =>
    formModal({
      title: 'Kechikish jarimasi', size: 'sm', okText: 'Saqlash',
      fields: [
        { key: 'penalty', label: "Har bir kechikkan kun uchun (so'm)", type: 'money', required: true },
        { key: 'grace', label: 'Kechirim (daqiqa) — shundan ortiq kechiksa jarima', type: 'number', required: true },
      ],
      rec: { penalty: rule.penalty, grace: rule.grace },
      onOk: async d => {
        await op('lateRuleSave', { penalty: Number(d.penalty), grace: Number(d.grace) });
        if (p && p.status !== 'approved') await op('payrollCalc', { month: st.month });
        toast('Saqlandi', 'ok');
        redraw();
      },
    });
  const total = (k: 'total' | 'counted' | 'notCounted' | 'lessons') => units.reduce((s, u) => s + u[k], 0);

  const setF = (k: Key, v: string) => {
    st[k] = v;
    if (k === 'month') { st.teacher = st.group = st.course = ''; if (!v) st.month = todayISO().slice(0, 7); }
    redraw();
  };
  const run = async (name: string, body: Record<string, unknown>, msg: string) => {
    try { await op(name, body); toast(msg, 'ok'); } catch (e) { toast((e as Error).message, 'err'); }
    redraw();
  };
  const approve = () =>
    openDialog(close => (
      <Modal title="Tasdiqlash" size="sm" okText="Tasdiqlash" onClose={close} onOk={() => run('payrollApprove', { month: st.month }, 'Tasdiqlandi')}>
        <p className="m-0">{`${monthLabel(st.month)} ish haqi `}<b>{`${money(netTot)} so'm`}</b> tasdiqlanadi. Tasdiqlangan oy keyingi o'zgarishlardan (tarif, davomat) ta'sirlanmaydi.</p>
      </Modal>
    ));
  const reopen = () =>
    formModal({
      title: 'Tasdiqni bekor qilish', size: 'sm', okText: 'Bekor qilish', cancelText: 'Yopish',
      fields: [{ key: 'reason', label: 'Sababi (audit jurnaliga yoziladi)', type: 'textarea', required: true }],
      onOk: async d => {
        await op('payrollReopen', { month: st.month, reason: d.reason });
        toast('Tasdiq bekor qilindi — endi qayta hisoblash mumkin', 'ok');
        redraw();
      },
    });

  const cols: Column<TeacherRow>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: "O'qituvchi F.I.Sh.", sort: r => r.name, render: r => (r.teacherId ? <a href={`#/teachers/${r.teacherId}`}>{r.name}</a> : <span className="text-bad">{r.name}</span>) },
    { label: 'Fan', render: r => join(r.courses) },
    { label: 'Fan turi', render: r => join(r.cats) },
    { label: 'Malaka', render: r => QUAL[r.qual] || '—' },
    { label: 'Guruhlar', render: r => join(r.groups) },
    { label: "O'quvchilar", num: true, sort: r => r.students, render: r => r.students },
    { label: '≥70%', num: true, render: r => <Badge tone="ok">{r.counted}</Badge> },
    { label: '<70%', num: true, render: r => <Badge tone="bad">{r.notCounted}</Badge> },
    { label: 'Darslar', num: true, render: r => r.lessons },
    { label: 'Birlik tarif', render: unitTariffs },
    { label: 'Ish haqi', num: true, sort: r => r.amount, render: r => money(r.amount) },
    { label: 'Kechikish', num: true, render: r => { const a = adj(r); return a.lates ? <span className="whitespace-nowrap text-bad" title={`${a.lates} marta kechikkan`}>{`−${money(a.lateFine)}`}<small className="ml-1 text-muted">{`(${a.lates})`}</small></span> : '—'; } },
    { label: 'Bonus / jarima', num: true, render: r => { const e = adj(r).extra; return e ? <span className={e < 0 ? 'text-bad' : 'text-ok'}>{`${e > 0 ? '+' : '−'}${money(Math.abs(e))}`}</span> : '—'; } },
    { label: "Qo'lga tegadi", num: true, sort: r => adj(r).net, render: r => <b>{money(adj(r).net)}</b> },
    {
      label: '',
      render: r => (
        <span className="whitespace-nowrap">
          <Button size="sm" onClick={() => teacherReport(p!, trs.find(t => t.id === r.id)!)}>Hisobot</Button>
          {!!r.teacherId && approved && (
            <>
              {' '}
              <Button size="sm" variant="primary" onClick={() => salaryModal({ ownerType: 'teacher', ownerId: r.teacherId!, amount: adj(r).net, note: `${monthLabel(st.month)} oyligi (avtomatik hisob)` }, redraw)}>To'lash</Button>
            </>
          )}
        </span>
      ),
    },
  ];

  return (
    <>
      <Filters>
        <label className="flex items-center gap-1.5">
          {'Oy: '}
          <TextInput type="month" className="min-w-filter" value={st.month} max={todayISO().slice(0, 7)} onChange={e => setF('month', e.target.value)} />
        </label>
        <Select className="min-w-filter" placeholder="Barcha o'qituvchilar" options={uniq(u => [u.teacherId || 0, u.teacherName])} value={st.teacher} onChange={e => setF('teacher', e.target.value)} />
        <Select className="min-w-filter" placeholder="Barcha guruhlar" options={uniq(u => [u.groupId, u.groupName])} value={st.group} onChange={e => setF('group', e.target.value)} />
        <Select className="min-w-filter" placeholder="Barcha fanlar" options={uniq(u => [u.courseId, u.courseName])} value={st.course} onChange={e => setF('course', e.target.value)} />
        <span className="flex-1"></span>
        <Button onClick={editRule} title="Kechikkan o'qituvchi oyligidan ayriladigan summa">{`Kechikish jarimasi: ${money(rule.penalty)}`}</Button>
        {approved ? (
          <Button onClick={reopen}>Tasdiqni bekor qilish</Button>
        ) : (
          <>
            <Button icon="refresh" disabled={busy} onClick={async () => { setBusy(true); await run('payrollCalc', { month: st.month }, 'Hisoblandi'); setBusy(false); }}>{p ? 'Qayta hisoblash' : 'Hisoblash'}</Button>
            {p && <Button variant="primary" onClick={approve}>Tasdiqlash</Button>}
          </>
        )}
        {p && (
          <>
            <Button icon="download" onClick={() => exportCsv(`ish-haqi-${st.month}`, unitCSVCols, units.map(u => ({ month: st.month, u })))}>Excel</Button>
            <Button icon="print" onClick={() => printReport(`Ish haqi — ${st.month}`, payrollHTML(st.month, approved, tot, trs))}>PDF</Button>
          </>
        )}
      </Filters>
      {!p ? (
        <div className="p-6.5 text-center text-bad">{`${monthLabel(st.month)} uchun hisob-kitob hali yo'q. «Hisoblash» tugmasini bosing.`}</div>
      ) : (
        <>
          <div className="mx-0 mt-1 mb-3 flex flex-wrap items-center gap-2.5">
            {approved ? (
              <>
                <Badge tone="ok">✔ Tasdiqlangan</Badge>
                <span className="text-muted">{`${p.approvedBy || ''}, ${dt(p.approvedAt)} — tarif yoki davomat o'zgarsa ham bu oy o'zgarmaydi`}</span>
              </>
            ) : (
              <>
                <Badge tone="warn">Qoralama</Badge>
                <span className="text-muted">{`Hisoblangan: ${dt(p.calculatedAt)} (${p.calculatedBy || ''}). Tasdiqlangach muzlatiladi.`}</span>
              </>
            )}
          </div>
          <KpiGrid className="mb-3">
            <Kp l="Qo'lga tegadi (jami)" v={money(netTot) + " so'm"} />
            <Kp l="Hisoblangan ish haqi" v={money(tot) + " so'm"} />
            <Kp l="Kechikish jarimalari" v={lateTot ? `−${money(lateTot)} so'm` : '0'} />
            <Kp l="O'qituvchilar" v={trs.filter(t => t.teacherId).length} />
            <Kp l="Jami o'quvchilar" v={total('total')} />
            <Kp l="Hisobga olinganlar (≥70%)" v={total('counted')} />
            <Kp l="Hisobga olinmaganlar (<70%)" v={total('notCounted')} />
            <Kp l="O'tilgan darslar" v={total('lessons')} />
          </KpiGrid>
          {p.warnings.length > 0 && (
            <details className="mb-3 rounded-card bg-card px-3 py-2.5 shadow-card">
              <summary className="cursor-pointer text-warn"><b>{`⚠ Ogohlantirishlar: ${p.warnings.length} ta`}</b> — ko'rish uchun bosing</summary>
              <ul className="mx-0 mt-2 mb-0 pl-4.5 text-body">{p.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </details>
          )}
          <DataTable
            id="payroll"
            perPage={50}
            rows={trs}
            cols={cols}
            rowKey={r => r.id}
            empty="Bu filtr bo'yicha ma'lumot yo'q"
            foot={
              <tr>
                <td colSpan={11} className={`${td} text-right`}><b>Oylik umumiy summa</b></td>
                <td className={`${td} text-right whitespace-nowrap`}>{money(tot)}</td>
                <td className={`${td} text-right whitespace-nowrap text-bad`}>{lateTot ? `−${money(lateTot)}` : '—'}</td>
                <td className={`${td} text-right whitespace-nowrap`}>{extraTot ? `${extraTot > 0 ? '+' : '−'}${money(Math.abs(extraTot))}` : '—'}</td>
                <td className={`${td} text-right whitespace-nowrap`}><b>{money(netTot)}</b></td>
                <td className={td}></td>
              </tr>
            }
          />
        </>
      )}
    </>
  );
}
