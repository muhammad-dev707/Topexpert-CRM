// Davomat taymeri: o'qituvchiga — bugungi davomat qancha vaqt ochiq; xodimga — holat + «Ochib berish» va faol ruxsatlar
import { useEffect, useState } from 'react';
import { archive, nameOf, store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { confirmDialog } from '@/components/common/Modal';
import { ATT_FROM, ATT_TO, activeUnlocks, attState, canUnlockAtt, hms, tashMs, tashNow, type Rec } from '../../../lib/core';
import { attUnlockModal } from './AttUnlockModal';

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const untilTxt = (ms: number) => { const t = new Date(ms + 5 * 3600e3).toISOString(); return `${t.slice(8, 10)}.${t.slice(5, 7)} ${t.slice(11, 16)}`; };
const KIND: Record<string, string> = { day: 'Kunlik', week: 'Haftalik', month: 'Oylik' };

// Har soniyada yangilanadigan qolgan vaqt; tugasa sahifa qayta chiziladi (qulf holati o'zgaradi)
function Countdown({ until, onEnd }: { until: number; onEnd: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => { if (until - Date.now() <= 0) { clearInterval(t); onEnd(); } else tick(x => x + 1); }, 1000);
    return () => clearInterval(t);
  }, [until, onEnd]);
  return <b data-att-timer className="text-timer tabular-nums">{hms(until - Date.now())}</b>;
}

const bar = 'mb-2.5 flex flex-wrap items-center gap-2 rounded-stat border px-3 py-2.25 text-tab';
const TONE = { ok: 'border-ok-line bg-ok-soft text-ok-ink', wait: 'border-warn-line bg-warn-soft text-warn-ink', off: 'border-bad-line bg-bad-soft text-bad-ink' };

export function AttTimerBar({ group: g, refresh }: { group: Rec; refresh: () => void }) {
  const n = tashNow(), win = `${hhmm(ATT_FROM)}–${hhmm(ATT_TO)}`, user = store.user;
  const timer = (until: number) => <Countdown until={until} onEnd={refresh} />;
  let main;
  if (user?.isTeacher) {
    const st = attState(n.date, g.id);
    main = st.ok
      ? <div className={`${bar} ${TONE.ok}`}>{`⏱ ${st.unlock ? `Davomat ochib berilgan (${dmy(st.unlock.from)}–${dmy(st.unlock.to)}) —` : 'Bugungi davomat ochiq —'} `}{timer(st.until!)}{' qoldi'}</div>
      : n.min < ATT_FROM
        ? <div className={`${bar} ${TONE.wait}`}>{`🔒 Davomat ${hhmm(ATT_FROM)} da ochiladi — `}{timer(tashMs(n.date, ATT_FROM))}{' qoldi'}</div>
        : <div className={`${bar} ${TONE.off}`}>{`🔒 Bugungi davomat yopildi (ish vaqti ${win}). Ochib berish uchun O'quv bo'limiga murojaat qiling`}</div>;
  } else {
    const open = n.min >= ATT_FROM && n.min < ATT_TO;
    main = (
      <div className={`${bar} ${open ? TONE.ok : TONE.off}`}>
        {`${open ? '⏱' : '🔒'} O'qituvchilar uchun davomat ${win}: ${open ? 'ochiq — ' : n.min < ATT_FROM ? 'yopiq, ochilishiga ' : 'bugun yopildi'}`}
        {open ? <>{timer(tashMs(n.date, ATT_TO))}{' qoldi'}</> : n.min < ATT_FROM ? <>{timer(tashMs(n.date, ATT_FROM))}{' qoldi'}</> : null}
        {canUnlockAtt() && <><span className="flex-1" /><Button size="sm" variant="primary" onClick={() => attUnlockModal(g, refresh)}>🔓 Davomatni ochib berish</Button></>}
      </div>
    );
  }
  const mine = activeUnlocks().filter(x => (!x.groupId || Number(x.groupId) === g.id) && (!user?.isTeacher || !x.teacherId || Number(x.teacherId) === user.id));
  const close = (id: number) => confirmDialog('Ochib berish bekor qilinadi — davomat yana yopiladi', async () => { await archive('attUnlocks', id); refresh(); });
  return (
    <>
      {main}
      {mine.length > 0 && (
        <div className="-mt-0.5 mb-2.5 flex flex-col gap-1.5">
          {mine.map(x => (
            <div key={x.id} className="flex flex-wrap items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 py-1.5 text-body">
              <Badge tone="info">{KIND[x.kind] || ''}</Badge>{' '}
              <b>{`${dmy(x.from)}${x.to !== x.from ? '–' + dmy(x.to) : ''}`}</b>
              {` · ${x.teacherId ? nameOf('teachers', Number(x.teacherId), 'fullname') : "barcha o'qituvchilar"} · ${x.groupId ? 'shu guruh' : 'barcha guruhlar'} · ${untilTxt(Date.parse(x.until))} gacha (`}
              {timer(Date.parse(x.until))}
              {canUnlockAtt() ? ') ' : ')'}
              {canUnlockAtt() && <><Button size="sm" onClick={() => close(x.id)}>Yopish</Button></>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
