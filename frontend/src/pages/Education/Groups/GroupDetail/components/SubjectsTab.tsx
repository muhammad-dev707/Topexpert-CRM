// «Fanlar» tabi: guruh fanlari jadvali va A/B ga bo'linadigan fanlar uchun bilim darajasi bo'yicha taqsimot
import { useRef } from 'react';
import { api } from '@/services/api';
import { archive, by, nameOf, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Modal, confirmDialog, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../../../components/FormModal';
import { balanceSubgroups, currentSem, fdate, groupSubjects, levelOf, load, scoreOf, subOf, subjectWeekly, sum, thresholdOf, type Enr, type Rec } from '../../../lib/core';
import { catName } from '../../../lib/actions';
import { subjectModal } from './SubjectModal';
import { btnTight } from './ui';

type Sts = (Enr & { student: Rec })[];

const tl = (id: number | null | undefined, lab = '') =>
  id ? <a href={`#/teachers/${id}`} className="text-info">{`${lab ? `${lab}: ` : ''}${nameOf('teachers', id, 'fullname')}`}</a> : <span className="text-muted">—</span>;

// Daraja ballarini kiritish (0-100): chegaradan yuqori — A, past — B, bo'sh — taqsimlanmagan
function ScoresModal({ group: g, courseId: cid, sts, refresh, onClose }: { group: Rec; courseId: number; sts: Sts; refresh: () => void; onClose: () => void }) {
  const x = groupSubjects(g.id).find(y => y.courseId === cid);
  const thr = thresholdOf(x);
  const box = useFirstFocus<HTMLDivElement>();
  const inputs = useRef<Record<number, HTMLInputElement | null>>({});
  const ok = async () => {
    for (const e of sts) {
      const inp = inputs.current[e.id]; if (!inp) continue;
      const en = by<Rec>('enrollments', e.id)!;
      const v = inp.value === '' ? null : Math.max(0, Math.min(100, Number(inp.value)));
      if (v === scoreOf(en, cid)) continue;
      const L = levelOf(v, thr);
      await api(`/api/enrollments/${en.id}`, 'PUT', { score: { ...(en.score || {}), [cid]: v }, sub: { ...(en.sub || {}), [cid]: L } });
    }
    await load(); toast("Ballar saqlandi, o'quvchilar A/B ga joylandi", 'ok'); refresh();
  };
  return (
    <Modal title={`${nameOf('courses', cid)} — daraja ballari`} onClose={onClose} onOk={ok}>
      <div ref={box} className="contents">
        <p className="mt-0 text-muted">Daraja testi yoki o'qituvchi bahosi (0-100). <b>{thr}</b> va undan yuqori — A guruh, past — B guruh. Bo'sh qoldirilsa — taqsimlanmagan.</p>
        <div className="max-h-scores overflow-auto">
          {sts.map(e => (
            <div key={e.id} className="flex items-center justify-between border-b border-line py-1">
              <span>{e.student.fullname}</span>
              <input type="number" min={0} max={100} ref={el => { inputs.current[e.id] = el; }} defaultValue={scoreOf(e, cid) ?? ''} className="w-20 text-center" />
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function SplitBlock({ x, sts, group: g, refresh }: { x: Rec; sts: Sts; group: Rec; refresh: () => void }) {
  const thr = thresholdOf(x);
  const move = async (e: Enr, to: string) => { const en = by<Rec>('enrollments', e.id)!; await save('enrollments', { id: en.id, sub: { ...(en.sub || {}), [x.courseId]: to } }); refresh(); };
  const row = (e: Enr & { student: Rec }, L: string) => {
    const sc = scoreOf(e, x.courseId);
    return (
      <div key={e.id} className="flex justify-between gap-1.5 py-0.75 text-field">
        <span>{`${e.student.fullname} `}<span title="Daraja bali"><Badge tone={sc === null ? 'default' : sc >= thr ? 'ok' : 'warn'}>{sc === null ? "ball yo'q" : sc}</Badge></span></span>
        <span>
          {(L === '' ? ['A', 'B'] : [L === 'A' ? 'B' : 'A']).map((T, i) => (
            <span key={T}>{i ? ' ' : ''}<button type="button" className={btnTight('px-1.5 py-0')} title={`${T} guruhga o'tkazish`} onClick={() => move(e, T)}>{`→ ${T}`}</button></span>
          ))}
        </span>
      </div>
    );
  };
  const col = (L: string, title: string, tid?: number | null) => {
    const list = sts.filter(e => subOf(e, x.courseId) === L).sort((p, q) => (scoreOf(q, x.courseId) ?? -1) - (scoreOf(p, x.courseId) ?? -1));
    return (
      <div>
        <div className="mb-1 font-semibold">{`${title} `}<Badge tone="ok">{list.length}</Badge> {tid ? <small className="text-muted">{nameOf('teachers', tid, 'fullname')}</small> : null}</div>
        {list.length ? list.map(e => row(e, L)) : <div className="text-muted">bo'sh</div>}
      </div>
    );
  };
  const scores = () => openDialog(close => <ScoresModal group={g} courseId={x.courseId} sts={sts} refresh={refresh} onClose={close} />);
  const autosplit = () => confirmDialog("Ball kiritilgan o'quvchilar chegara ball bo'yicha A/B ga qayta joylanadi (qo'lda o'tkazilganlar ham)", async () => {
    const n = await balanceSubgroups(g.id, { force: true }); toast(`${n || 0} ta o'quvchi qayta joylandi`, 'ok'); refresh();
  });
  return (
    <div className="mt-3 rounded-card bg-card p-3 shadow-card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <b>{`${nameOf('courses', x.courseId)} — bilim darajasi bo'yicha A/B `}<small className="text-muted">{`(A: ${thr} ball va yuqori)`}</small></b>
        <span className="flex gap-1.5">
          <Button size="sm" variant="primary" onClick={scores}>Daraja ballarini kiritish</Button>
          <Button size="sm" onClick={autosplit}>Ball bo'yicha qayta bo'lish</Button>
        </span>
      </div>
      <div className="grid grid-cols-3 gap-4 max-le700:grid-cols-1">
        {col('A', 'A guruh (kuchli)', x.teacherId)}
        {col('B', "B guruh (boshlang'ich)", x.teacherIdB)}
        {col('', 'Taqsimlanmagan')}
      </div>
    </div>
  );
}

export function SubjectsTab({ group: g, sts, refresh, enter }: { group: Rec; sts: Sts; refresh: () => void; enter: (v: string) => void }) {
  const cs = groupSubjects(g.id);
  const cols: Column<Rec>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: 'Fan', sort: r => nameOf('courses', r.courseId), render: r => <b>{nameOf('courses', r.courseId)}</b> },
    { label: 'Fan turi', render: r => { const c = r.salaryCategory || by<Rec>('courses', r.courseId)?.salaryCategory; return c ? <Badge tone="pri">{catName(c) || c}</Badge> : <Badge tone="warn">belgilanmagan</Badge>; } },
    { label: 'Format', render: r => (r.split ? <Badge tone="pri">A / B</Badge> : 'Butun sinf') },
    { label: "O'qituvchi", render: r => (r.split ? <>{tl(r.teacherId, 'A')}<br />{tl(r.teacherIdB, 'B')}</> : tl(r.teacherId)) },
    {
      label: 'Haftasiga dars',
      num: true,
      render: r => { const w = subjectWeekly(r); return !w.n && !w.b ? <span className="text-muted" title="Dars jadvaliga kiritilgach chiqadi">jadvalda yo'q</span> : r.split ? `A: ${w.a} · B: ${w.b} para` : `${w.n} para`; },
    },
    { label: "O'quv davri", render: r => (r.startDate || g.startDate ? `${fdate(r.startDate || g.startDate)} — ${fdate(r.endDate || g.endDate)}` : <span className="text-muted">—</span>) },
    {
      label: 'Fan ichi',
      render: r => (r.split ? ['A', 'B'] : ['']).map((L, i) => (
        <span key={L}>{i ? ' ' : ''}<Button size="sm" variant="primary" onClick={() => enter(L ? `${r.courseId}:${L}` : String(r.courseId))}>{`Kirish${L ? ' ' + L : ''}`}</Button></span>
      )),
    },
    {
      label: '',
      render: r => <>
        <Button size="sm" icon="edit" onClick={() => subjectModal({ groupId: g.id, rec: by<Rec>('classSubjects', r.id), after: refresh })} />{' '}
        <Button size="sm" icon="trash" onClick={() => confirmDialog('Fan guruhdan olib tashlanadi', async () => { await archive('classSubjects', r.id); refresh(); })} />
      </>,
    },
  ];
  return (
    <>
      <div className="mb-2.5 flex items-center justify-between">
        <div className="text-muted">Fanlar: <b>{cs.length}</b> ta · dars jadvalida haftasiga jami <b>{sum(cs, x => subjectWeekly(x).n)}</b>{` para (${currentSem()}-semestr) · guruhdagi `}<b>{sts.length}</b> ta o'quvchi barcha fanlarga avtomatik kiritiladi</div>
        <Button variant="primary" icon="plus" onClick={() => subjectModal({ groupId: g.id, after: refresh })}>Fan biriktirish</Button>
      </div>
      <DataTable id="gsubj" cols={cols} rows={cs} rowKey={r => r.id} empty="Bu guruhga hali fan biriktirilmagan. «Fan biriktirish» tugmasini bosing." />
      {cs.filter(x => x.split).map(x => <SplitBlock key={x.id} x={x} sts={sts} group={g} refresh={refresh} />)}
    </>
  );
}
