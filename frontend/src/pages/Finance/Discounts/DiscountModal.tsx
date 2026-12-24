// «Chegirma qo'shish» oynasi: summa (oyiga) yoki foiz; muddati — oylik (bir oy), semestr tugaguncha (joriy semestr)
// yoki yillik (o'quv yili oxirigacha). Pastda — oldindan hisob: oylik to'lov, chegirma, jami va oylar.
import { useState, type ReactNode } from 'react';
import { by, op, store } from '@/services/store';
import { currentSem, discMonth, groupPrice, semesters, studyMonths } from '@/utils/helpers';
import { money, todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { formatMoneyInput, parseMoney } from '@/utils/format';
import type { Enrollment, Group } from '@/utils/types';
import { Field, FormGrid, Select, TextArea, TextInput } from '@/components/common/form/controls';
import { Modal, openDialog } from '@/components/common/Modal';
import { Stat, StatRow } from '@/components/common/Stat';
import { PERIODS, monthLabel, type Period } from './discounts';

export interface DiscountModalOptions {
  studentId?: number;
  groupId?: number;
  after?: () => unknown;
}

type Kind = 'sum' | 'percent';
type Enr = Enrollment & { status?: string; monthlyPrice?: number | null };

const KINDS: [Kind, string][] = [['sum', "Summa (so'm)"], ['percent', 'Foiz (%)']];
const fdateS = (d: string) => d.split('-').reverse().join('.');

// Tanlov tugmalari (eski .seg)
function Seg<T extends string>({ items, value, onPick }: { items: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {items.map(([k, l]) => (
        <button
          key={k}
          type="button"
          onClick={() => onPick(k)}
          className={`cursor-pointer rounded-control border px-5 py-1.75 font-[inherit] ${k === value ? 'border-primary bg-primary text-white' : 'border-seg-line bg-seg-bg text-primary'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

// Oylar ro'yxati matni: ketma-ket matnlar bitta satrga qo'shiladi (eski HTML bilan bir xil ko'rinish uchun); { small } — kichik izoh
function joinNodes(parts: (string | { small: string })[]): ReactNode[] {
  const out: (string | { small: string })[] = [];
  for (const p of parts) {
    if (typeof p === 'string' && typeof out[out.length - 1] === 'string') out[out.length - 1] += p;
    else out.push(p);
  }
  return out.map((p, i) => (typeof p === 'string' ? p : <small key={i}>{p.small}</small>));
}

function DiscountModal({ opts, onClose }: { opts: DiscountModalOptions; onClose: () => void }) {
  const D = store.data;
  const sem = semesters()[currentSem() - 1] || ({} as { to?: string });
  const semEnd = String(sem.to || '').slice(0, 7);
  const cats = D.discountCategories || [];
  const stuOpts = opts.groupId
    ? D.enrollments.filter(e => e.groupId === Number(opts.groupId) && (e as Enr).status !== 'Sinov').map(e => by('students', e.studentId)).filter(Boolean)
    : D.students || [];

  // talabaning faol (sinovdan tashqari) guruhlari
  const ens = (sid: number | null) => (sid ? (D.enrollments as Enr[]).filter(e => e.studentId === sid && e.status !== 'Sinov' && by('groups', e.groupId)) : []);
  const monthsOf = (sid: number | null, gid: number | null) => {
    const e = ens(sid).find(x => x.groupId === gid);
    return e ? studyMonths(by<Group>('groups', e.groupId)) : [];
  };
  // guruh va boshlanish oyini ro'yxatga moslash
  const fit = (sid: number | null, gid: number | null, start: string) => {
    const es = ens(sid);
    if (!es.some(e => e.groupId === gid)) gid = es[0]?.groupId || null;
    const ms = monthsOf(sid, gid), cur = todayISO().slice(0, 7);
    if (!ms.includes(start)) start = ms.find(m => m >= cur) || ms[ms.length - 1] || '';
    return { gid, start };
  };

  const [st, setSt] = useState(() => {
    const sid = opts.studentId ? Number(opts.studentId) : null;
    return { sid, ...fit(sid, opts.groupId ? Number(opts.groupId) : null, ''), kind: 'sum' as Kind, period: 'month' as Period, value: '', cat: '', note: '' };
  });
  type State = typeof st;
  const update = (patch: Partial<State>) => setSt(s => ({ ...s, ...patch }));

  const calc = (s: State) => {
    const e = ens(s.sid).find(x => x.groupId === s.gid);
    if (!e) return null;
    const g = by<Group>('groups', e.groupId), ms = monthsOf(s.sid, s.gid);
    const monthly = e.monthlyPrice != null ? Number(e.monthlyPrice) : groupPrice(g), v = parseMoney(s.value);
    const until = s.period === 'month' ? s.start : s.period === 'year' ? ms[ms.length - 1] : semEnd || s.start;
    const per = s.kind === 'percent' ? Math.round((monthly * Math.min(100, v)) / 100) : Math.min(v, monthly);
    const rows = ms.filter(m => m >= s.start && m <= until).map(m => {
      const left = Math.max(0, monthly - discMonth(s.sid!, s.gid!, m));
      return { m, a: Math.min(per, left), left };
    });
    return { monthly, per, rows, until, total: rows.reduce((x, r) => x + r.a, 0) };
  };
  const c = calc(st);

  const pickKind = (kind: Kind) =>
    update({ kind, value: kind === 'percent' ? String(parseMoney(st.value) || '').slice(0, 3) : formatMoneyInput(st.value) });
  const pickCat = (cat: string) => {
    const r = by<{ id: number; amount?: number }>('discountCategories', cat);
    update(r?.amount && !st.value ? { cat, value: st.kind === 'percent' ? String(r.amount) : formatMoneyInput(r.amount) } : { cat });
  };

  const submit = async () => {
    const v = parseMoney(st.value);
    if (!st.sid) throw new Error('Talabani tanlang');
    if (!c) throw new Error('Guruhni tanlang');
    if (!(v > 0)) throw new Error('Chegirma miqdorini kiriting');
    if (st.kind === 'percent' && v > 100) throw new Error('Foiz 100 dan oshmasin');
    if (!c.total) throw new Error('Tanlangan oylar uchun chegirma qolmagan');
    await op('discount', { studentId: st.sid, groupId: st.gid, categoryId: st.cat || null, kind: st.kind, value: v, period: st.period, startMonth: st.start, untilMonth: c.until, note: st.note });
    toast(`Chegirma berildi: ${money(c.total)}`, 'ok');
    await opts.after?.();
  };

  const es = ens(st.sid);
  const ms = monthsOf(st.sid, st.gid);
  const percent = st.kind === 'percent';

  return (
    <Modal title="Chegirma qo'shish" size="lg" okText="Chegirma berish" onClose={onClose} onOk={submit}>
      <FormGrid>
        {!opts.studentId && (
          <Field label="Talaba *">
            <Select
              className="w-full"
              autoFocus
              placeholder="— tanlang —"
              options={stuOpts.map(x => ({ value: x!.id, label: String(x!.fullname) }))}
              value={st.sid ? String(st.sid) : ''}
              onChange={e => { const sid = Number(e.target.value) || null; setSt(s => ({ ...s, sid, ...fit(sid, s.gid, s.start) })); }}
            />
          </Field>
        )}
        <Field label="Guruh *">
          <Select
            className="w-full"
            autoFocus={!!opts.studentId}
            options={es.length ? es.map(e => ({ value: e.groupId, label: by<Group>('groups', e.groupId)!.name })) : [{ value: '', label: "— faol guruhi yo'q —" }]}
            value={st.gid ? String(st.gid) : ''}
            onChange={e => { const gid = Number(e.target.value) || null; setSt(s => ({ ...s, ...fit(s.sid, gid, s.start) })); }}
          />
        </Field>
        <Field label="Chegirma turi (sabab)">
          <Select className="w-full" placeholder="—" options={cats.map(x => ({ value: x.id, label: String(x.name) }))} value={st.cat} onChange={e => pickCat(e.target.value)} />
        </Field>
        <Field label="Chegirma qanday kiritiladi" full>
          <Seg items={KINDS} value={st.kind} onPick={pickKind} />
        </Field>
        <Field label={percent ? 'Chegirma foizi (%) *' : "Chegirma summasi (oyiga, so'm) *"}>
          {/* foizda — oddiy raqam, summada — xonalarga bo'linadi */}
          <TextInput
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className="w-full"
            placeholder={percent ? 'masalan 10 yoki 15' : 'masalan 500 000'}
            value={st.value}
            onChange={e => update({ value: percent ? e.target.value : formatMoneyInput(e.target.value) })}
          />
        </Field>
        <Field label="Qaysi oydan boshlab">
          <Select className="w-full" options={ms.map(m => ({ value: m, label: monthLabel(m) }))} value={st.start} onChange={e => update({ start: e.target.value })} />
        </Field>
        <Field label="Amal qilish muddati" full>
          <Seg items={Object.entries(PERIODS) as [Period, string][]} value={st.period} onPick={period => update({ period })} />
        </Field>
        <Field label="Izoh" full>
          <TextArea className="w-full" rows={2} value={st.note} onChange={e => update({ note: e.target.value })} />
        </Field>
      </FormGrid>
      <div className="mt-3 rounded-stat border border-dashed border-line bg-soft p-3">
        {!c ? (
          <div className="text-muted">Talaba va guruhni tanlang</div>
        ) : (
          <>
            <StatRow>
              <Stat label="Oylik to'lov" value={money(c.monthly)} />
              <Stat label="Chegirma (oyiga)" value={money(c.per)} />
              <Stat label="Chegirmadan keyin oyiga" value={money(Math.max(0, c.monthly - c.per))} />
              <Stat label={`Jami chegirma (${c.rows.length} oy)`} value={money(c.total)} />
            </StatRow>
            {c.rows.length ? (
              <div className="mt-2 text-field text-muted">
                {joinNodes([
                  'Oylar: ',
                  ...c.rows.flatMap((r, i) => [
                    (i ? ', ' : '') + monthLabel(r.m),
                    ...(r.a < c.per ? [' ', { small: `(${r.a ? money(r.a) : "to'liq chegirilgan"})` }] : []),
                  ]),
                  st.period === 'semester' ? ` · ${currentSem()}-semestr ${sem.to ? fdateS(sem.to) : ''} gacha` : '',
                ])}
              </div>
            ) : (
              <div className="mt-2 text-muted">Tanlangan muddatda o'qish oyi yo'q</div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function discountModal(opts: DiscountModalOptions = {}) {
  openDialog(close => <DiscountModal opts={opts} onClose={close} />);
}
