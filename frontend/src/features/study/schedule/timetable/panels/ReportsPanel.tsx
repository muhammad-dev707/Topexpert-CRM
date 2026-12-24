// Hisobotlar: xonalar samaradorligi va bo'sh xona topish
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addD, call, D, DF, monday, st, wd } from '../model';
import { btn, openModal, TBL, TD, TH, TR } from '../components/ui';
import { CLIST } from '../components/dialogs';

// eski .seg tugmalari
export const SEG = 'inline-flex flex-wrap gap-1.5';
export const segBtn = (on: boolean) => `cursor-pointer rounded-control border px-5 py-1.75 ${on ? 'border-primary bg-primary text-white' : 'border-tt-chip-line bg-tt-chip text-primary'}`;
// eski .jx-filters qatori
export const FILTERS = 'flex flex-wrap items-center gap-2';
const FSEL = 'max-w-tt-sel px-2 py-1.5';
const H4 = 'mx-0 mt-3.5 mb-1.5 text-tt14 text-head';
const ROOM = 'mr-1.5 mb-1.5 inline-block rounded-control border px-2.5 py-1 text-field';

const Bar = ({ v }: { v: number | null }) => v == null ? <span className="text-muted">—</span> : (
  <div className="relative h-4.5 min-w-tt-bar rounded-badge bg-tt-grid"><i className="absolute inset-y-0 left-0 rounded-badge bg-tt-bar" style={{ width: `${Math.min(100, v)}%` }} /><span className="relative pl-1.5 text-label leading-4.5">{`${v}%`}</span></div>
);

export function reportsPanel() {
  openModal('Hisobotlar', 'lg', () => <Reports />);
}
function Reports() {
  const wk = monday(D.today);
  const [tab, setTab] = useState<'eff' | 'free'>('eff');
  const [eff, setEff] = useState<ReactNode>(null); const [free, setFree] = useState<ReactNode>(null);
  const box = useRef<HTMLDivElement>(null);
  const q = (a: string, k: string) => box.current!.querySelector<HTMLInputElement>(`[${a}="${k}"]`)!.value;
  const runEff = async () => {
    const r = await call('GET', `/api/rooms/efficiency?from=${q('data-ef', 'from')}&to=${q('data-ef', 'to')}`);
    if (!r.ok) { setEff(<p>{r.j.error}</p>); return; }
    const j = r.j;
    setEff(<>
      <p className="text-muted">{`${j.days} ish kuni, ish vaqti ${j.work}. Vaqt bo'yicha — band daqiqalar (ustma-ust darslar bir marta) ÷ ish daqiqalari; o'rin bo'yicha — o'quvchilar ÷ sig'im, darslar bo'yicha o'rtacha.${j.total.excluded.length ? ` Sig'imi kiritilmagan xonalar o'rin hisobidan chiqarildi: ${j.total.excluded.join(', ')}.` : ''}`}</p>
      <table className={TBL}>
        <thead><tr>{['Xona', 'Qavat', "Sig'im", 'Darslar', 'Band soat', "Vaqt bo'yicha", "O'rin bo'yicha"].map(h => <th key={h} className={TH}>{h}</th>)}</tr></thead>
        <tbody>{j.rooms.map((x: any, i: number) => <tr key={i} className={TR}><td className={TD}>{x.name}</td><td className={TD}>{x.floor ?? '—'}</td><td className={TD}>{x.capacity ?? 'kiritilmagan'}</td><td className={TD}>{x.lessons}</td><td className={TD}>{(x.busyMin / 60).toFixed(1)}</td><td className={TD}><Bar v={x.timePct} /></td><td className={TD}><Bar v={x.seatPct} /></td></tr>)}</tbody>
        <tfoot><tr><th colSpan={5} className={TH}>Jami</th><th className={TH}><Bar v={j.total.timePct} /></th><th className={TH}><Bar v={j.total.seatPct} /></th></tr></tfoot>
      </table>
    </>);
  };
  const runFree = async () => {
    const r = await call('GET', `/api/rooms/free?day=${q('data-fr', 'day')}&start=${q('data-fr', 'start')}&end=${q('data-fr', 'end')}&seats=${q('data-fr', 'seats')}`);
    if (!r.ok) { setFree(<p>{r.j.error}</p>); return; }
    const j = r.j;
    setFree(<>
      <h4 className={H4}>{`Bo'sh va sig'adi — ${j.free.length}`}</h4>
      {j.free.length ? j.free.map((x: any, i: number) => <span key={i} className={`${ROOM} border-tt-green-line2 bg-tt-green-bg`}>{`${x.name} `}<small>{x.unknownCapacity ? "sig'im noma'lum" : x.capacity + " o'rin"}</small></span>) : <p className="text-muted">Topilmadi</p>}
      <h4 className={H4}>{`Bo'sh, lekin kichik — ${j.small.length}`}</h4>
      {j.small.length ? j.small.map((x: any, i: number) => <span key={i} className={`${ROOM} border-tt-border`}>{`${x.name} `}<small>{`${x.capacity} o'rin`}</small></span>) : <p className="text-muted">—</p>}
      <h4 className={H4}>{`Band — ${j.busy.length}`}</h4>
      <ul className={CLIST}>{j.busy.map((x: any, i: number) => <li key={i}><b>{x.name}</b>{`: ${x.lessons.join('; ')}`}</li>)}</ul>
    </>);
  };
  useEffect(() => { runEff(); }, []);
  return (
    <div ref={box}>
      <div className={`${SEG} mb-3`}>
        <button type="button" data-tab="eff" className={segBtn(tab === 'eff')} onClick={() => setTab('eff')}>Xonalar samaradorligi</button>
        <button type="button" data-tab="free" className={segBtn(tab === 'free')} onClick={() => setTab('free')}>Bo'sh xona topish</button>
      </div>
      <div data-pane="eff" hidden={tab !== 'eff'}>
        <div className={FILTERS}><label>Dan <input type="date" data-ef="from" defaultValue={wk} /></label><label>Gacha <input type="date" data-ef="to" defaultValue={addD(wk, 5)} /></label><button type="button" data-efgo className={btn('primary')} onClick={runEff}>Hisoblash</button></div>
        <div data-efout>{eff}</div>
      </div>
      <div data-pane="free" hidden={tab !== 'free'}>
        <div className={FILTERS}>
          <label>Kun <select data-fr="day" className={FSEL} defaultValue={String(wd(st.date || D.today))}>{[1, 2, 3, 4, 5, 6, 7].map(d => <option key={d} value={d}>{DF[d]}</option>)}</select></label>
          <label>Boshlanish <input type="time" step="300" data-fr="start" defaultValue="08:30" /></label>
          <label>Tugash <input type="time" step="300" data-fr="end" defaultValue="09:50" /></label>
          <label>O'quvchilar <input type="number" min="0" data-fr="seats" defaultValue="25" className="w-20" /></label>
          <button type="button" data-frgo className={btn('primary')} onClick={runFree}>Topish</button>
        </div>
        <div data-frout>{free}</div>
      </div>
    </div>
  );
}
