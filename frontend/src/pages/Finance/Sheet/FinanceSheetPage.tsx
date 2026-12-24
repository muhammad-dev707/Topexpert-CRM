// Moliya jadvali — Google Sheets'dagi «TOPEX TEXNIKUMI-9» moliya jadvali (faqat o'qish).
// Server jadvalni har N daqiqada o'zi yangilaydi; bu sahifa keshdagi listlarni ko'rsatadi.
import { useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { toast } from '@/components/common/toast';
import { BarRows } from '@/components/common/BarRows';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { KpiGrid, KpiTile } from '@/components/common/KpiTile';
import { PageHead } from '@/components/common/PageHead';
import { NUM, summary, when, type Rows } from './sheetSummary';
import { LedgerCard, type LedgerInfo } from './LedgerCard';

interface SheetInfo { gid: number; title: string; rowCount: number }
interface Status { configured: boolean; syncedAt: string; error: string; errorAt: string; everyMin: number; sheets: SheetInfo[]; ledger?: LedgerInfo | null; ledgerError?: string }
interface Sheet { rows: Rows }
const PAGE = 300;

function SetupCard({ error }: { error: string }) {
  const code = 'rounded-tag bg-soft-2 px-1.25 py-px text-field';
  return (
    <Card>
      <h3 className="m-0 mb-1.5 text-h3">Moliya jadvali hali ulanmagan</h3>
      <p className="m-0 mb-3 text-muted">Server jadvalni <b>faqat o'qiydi</b> — Google jadvalga hech narsa yozilmaydi. Bir martalik sozlash:</p>
      <ol className="m-0 grid gap-1.5 pl-5">
        <li>Google Cloud Console'da loyiha oching va <b>Google Sheets API</b>ni yoqing.</li>
        <li><b>Service account</b> (xizmat hisobi) yarating va unga <b>JSON kalit</b> yuklab oling.</li>
        <li>Moliya jadvalini xizmat hisobining e-pochtasiga (<code className={code}>…@….iam.gserviceaccount.com</code>) <b>«Ko'ruvchi»</b> qilib ulashing.</li>
        <li>Serverda (Railway → Variables) <code className={code}>GOOGLE_SA_JSON</code> = JSON kalit matni va <code className={code}>GSHEET_FINANCE_ID</code> = jadval ID'si qo'yiladi.</li>
      </ol>
      {error && <p className="mx-0 mt-2.5 mb-0 text-bad">{error}</p>}
    </Card>
  );
}

// Bitta listning jadvali: qidiruv, 300 qatordan ko'rsatish
function Grid({ sh, q, setQ, shown, more }: { sh: Sheet; q: string; setQ: (v: string) => void; shown: number; more: () => void }) {
  const ql = q.toLowerCase();
  const rows = sh.rows.map((r, i) => [i + 1, r] as const).filter(([, r]) => !ql || r.some(c => c.toLowerCase().includes(ql)));
  const cols = Math.max(1, ...sh.rows.map(r => r.length));
  const td = 'overflow-hidden border-r border-b border-r-sheet-col border-b-row-line px-2.5 py-1.5 align-top text-ellipsis whitespace-nowrap max-w-sheet-cell group-hover:bg-row-hover';
  return (
    <>
      <div className="mb-2.5 flex items-center gap-3 text-body">
        <input type="search" placeholder="Shu listdan qidirish…" className="max-w-sheet-search" value={q} onChange={e => setQ(e.target.value)} />
        <span className="text-muted">{`${rows.length} qator${ql ? ` (jami ${sh.rows.length})` : ''}`}</span>
      </div>
      <div className="max-h-sheet-h overflow-auto rounded-stat border border-line max-sheet:max-h-sheet-h-sm">
        <table className="min-w-full border-separate border-spacing-0 text-field">
          <tbody>
            {rows.length ? rows.slice(0, shown).map(([n, r], k) => {
              const head = !ql && k === 0;
              return (
                <tr key={n} className="group">
                  <th className={`${td.replace(' group-hover:bg-row-hover', '')} sticky left-0 min-w-sheet-n bg-soft text-right text-tiny font-medium text-muted ${head ? 'z-3' : 'z-1'}`}>{n}</th>
                  {Array.from({ length: cols }, (_, c) => {
                    const v = r[c] || ''; const isN = !!v && NUM.test(v);
                    return (
                      <td key={c} className={`${td} ${head ? 'sticky top-0 z-2 bg-sheet-head font-semibold text-head' : ''} ${isN ? 'text-right tabular-nums' : ''} ${isN && /^[-−]/.test(v) ? 'text-bad' : ''}`} title={v.length > 40 ? v : ''}>
                        {v.length > 140 ? v.slice(0, 140) + '…' : v}
                      </td>
                    );
                  })}
                </tr>
              );
            }) : (
              <tr className="group"><td className={`${td} text-center text-bad`}>{sh.rows.length ? 'Hech narsa topilmadi' : "Bu list bo'sh"}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > shown && <div className="mt-2.5 text-center"><Button onClick={more}>{`Yana ${Math.min(PAGE, rows.length - shown)} qator ko'rsatish`}</Button></div>}
    </>
  );
}

export function FinanceSheetPage() {
  const [st, setSt] = useState<Status | null>(null);
  const [gid, setGid] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<{ sm: ReturnType<typeof summary>; sh: Sheet; gid: number } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const cache = useRef(new Map<number, Promise<Sheet>>());
  const load = (g: number) => { let p = cache.current.get(g); if (!p) { p = api<Sheet>('/api/gsheet/' + g); cache.current.set(g, p); } return p; };

  useEffect(() => { api<Status>('/api/gsheet').then(setSt); }, []);
  // list yoki holat o'zgarganda: kerakli listlarni yuklab, keyin almashtiramiz (eski sahifa kabi — yuklanguncha avvalgisi turadi)
  useEffect(() => {
    if (!st || !st.configured || !st.sheets.length) return;
    const g = gid ?? (st.sheets.find(s => s.title === 'Dashboard') || st.sheets[0]).gid;
    if (gid == null) { setGid(g); return; }
    let live = true;
    (async () => {
      const o: Record<string, Rows> = {};
      for (const s of st.sheets.filter(s => ['Rahbariyat_data', 'Cash Flow'].includes(s.title))) o[s.title] = (await load(s.gid)).rows;
      const sh = await load(g);
      if (live) setView({ sm: summary(o), sh, gid: g });
    })();
    return () => { live = false; };
  }, [st, gid]);

  if (!st) return <Card><div className="p-6.5 text-center text-bad">Yuklanmoqda…</div></Card>;

  const sync = async () => {
    setSyncing(true);
    try { const ns = await api<Status>('/api/gsheet/sync', 'POST'); cache.current.clear(); toast('Moliya jadvali yangilandi', 'ok'); setSt(ns); }
    catch (e) { toast((e as Error).message, 'err'); }
    setSyncing(false);
  };
  const head = (
    <PageHead title="Moliya jadvali">
      {st.configured && (
        <>
          <span className="mr-2.5 inline-flex items-center gap-1.5 text-body text-muted max-sheet:hidden" title={`Server jadvalni har ${st.everyMin} daqiqada o'zi yangilaydi`}>
            <Icon name="refresh" className="size-3.5 shrink-0" />{' Yangilandi: '}<b>{when(st.syncedAt)}</b>{` · har ${st.everyMin} daq.`}
          </span>
          <Button icon="refresh" disabled={syncing} onClick={sync}>Hozir yangilash</Button>
        </>
      )}
    </PageHead>
  );

  if (!st.configured || !st.sheets.length) {
    return (
      <>
        {head}
        {st.configured
          ? <Card><p className="m-0 text-muted">{'Jadval hali yuklanmagan. '}{st.error ? <span className="text-bad">{st.error}</span> : 'Bir necha soniyadan keyin sahifani yangilang.'}</p></Card>
          : <SetupCard error={st.error} />}
      </>
    );
  }
  if (!view) return null;
  const { sm, sh } = view;
  return (
    <>
      {head}
      {st.error && (
        <Card className="mb-3.5 flex items-center gap-2 border-l-4 border-sheet-warn-line bg-sheet-warn text-tab">
          <Icon name="alert" className="size-4.5 flex-none text-sheet-warn-ico" />
          {` Oxirgi yangilashda xato (${when(st.errorAt)}): ${st.error}. Ko'rsatilayotgan ma'lumot — ${when(st.syncedAt)} holatiga.`}
        </Card>
      )}
      <LedgerCard info={st.ledger || null} error={st.ledgerError} />
      {sm.cards.length > 0 && (
        <KpiGrid className="mb-3.5">
          {sm.cards.map(c => (
            <KpiTile
              key={c.title}
              label={c.title}
              value={c.tone ? <span className={c.tone === 'neg' ? 'text-bad' : 'text-ok'}>{c.value}</span> : c.value}
              valueClassName="text-kpi-md"
              sub={<small className="text-muted">{c.sub}</small>}
              style={{ borderLeft: `4px solid ${c.color}` }}
            />
          ))}
        </KpiGrid>
      )}
      {sm.months.length > 0 && (
        <Card className="mb-3.5">
          <h4 className="m-0 mb-2">Oylar bo'yicha yig'im (reja bajarilishi)</h4>
          <BarRows items={sm.months} max={100} green />
        </Card>
      )}
      <Card>
        <div className="mb-2.5 flex gap-1.5 overflow-x-auto border-b border-line pb-2.5" role="tablist">
          {st.sheets.map(s => {
            const on = s.gid === view.gid;
            return (
              <button
                key={s.gid}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => { setGid(s.gid); setQ(''); setShown(PAGE); }}
                className={`inline-flex flex-none cursor-pointer items-center gap-1.5 rounded-pill border px-3 py-1.5 font-[inherit] text-body whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${on ? 'border-primary bg-primary text-white' : 'border-line bg-white text-inherit hover:border-primary hover:text-primary'}`}
              >
                {s.title}
                <small className={`rounded-pill px-1.5 text-tiny ${on ? 'bg-white/20 text-white' : 'bg-soft-2 text-muted'}`}>{s.rowCount}</small>
              </button>
            );
          })}
        </div>
        <Grid sh={sh} q={q} setQ={v => { setQ(v); setShown(PAGE); }} shown={shown} more={() => setShown(shown + PAGE)} />
      </Card>
    </>
  );
}
