// Moliya jadvali — Google Sheets'dagi «TOPEX TEXNIKUMI-9» moliya jadvali (faqat o'qish).
// Server jadvalni har N daqiqada o'zi yangilaydi; bu sahifa keshdagi listlarni ko'rsatadi.
import { api, esc, ico, toast, barChart, S } from './core.js';

const NUM = /^[-−]?\s*[\d\s,.]+%?$|^#DIV\/0!$/;
const num = v => { const n = Number(String(v || '').replace(/[\s,]/g, '').replace('−', '-').replace(/%$/, '')); return Number.isFinite(n) ? n : 0; };
const mln = n => (n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }).replace(/,/g, '.') + ' mln';
const when = iso => { if (!iso) return '—'; const d = new Date(iso); return d.toLocaleDateString('ru-RU') + ' ' + d.toTimeString().slice(0, 5); };
const PAGE = 300;

// Asosiy ko'rsatkichlar: Rahbariyat_data va Cash Flow listlaridan (topilmasa — ko'rsatilmaydi)
function summary(sheets) {
  const out = { cards: [], months: [] };
  const rd = sheets['Rahbariyat_data'];
  if (rd) {
    const i = rd.findIndex(r => r[0] === 'oquvchi'); const h = rd[i] || [], v = rd[i + 1] || [];
    const g = k => v[h.indexOf(k)];
    if (i >= 0) {
      const reja = num(g('reja')), tush = num(g('tushum'));
      out.cards.push(['O\'quvchilar', g('oquvchi'), `${g('qarzdor') || 0} ta qarzdor`, '#5272be']);
      out.cards.push(['Yillik kontrakt', mln(reja), 'jami shartnoma summasi', '#64748b']);
      out.cards.push(['Tushum', mln(tush), `${reja ? Math.round(tush / reja * 100) : 0}% yig'ildi`, '#10b981']);
      out.cards.push(['Bugungi qarzdorlik', `<span class="neg">${mln(num(g('qarz')))}</span>`, 'muddati o\'tgan to\'lovlar', '#dc2626']);
      out.cards.push(['Yil oxirigacha qoldiq', mln(num(g('qoldiq'))), `holat: ${esc(g('sana') || '')}`, '#f59e0b']);
    }
    const mi = rd.findIndex(r => r[0] === 'oy');
    if (mi >= 0) for (const r of rd.slice(mi + 1)) { if (!r[0]) break; out.months.push({ label: r[0] + (r[2] ? ` · ${r[2]}` : ''), value: Math.round(num(r[8]) * 100), fmt: Math.round(num(r[8]) * 100) + '%' }); }
  }
  const cf = sheets['Cash Flow'];
  if (cf) {
    const fc = (cf[0] || []).indexOf('FAKT'); const row = n => cf.find(r => String(r[0]).replace(/\s/g, '').toLowerCase() === n);
    if (fc > 0) {
      const inc = num(row('jamitushum')?.[fc]), exp = num(row('xarajatlarjami')?.[fc]);
      if (inc || exp) {
        out.cards.push(['Cash Flow: kirim', mln(inc), 'o\'quv yili boshidan (fakt)', '#0ea5e9']);
        out.cards.push(['Cash Flow: chiqim', mln(exp), 'o\'quv yili boshidan (fakt)', '#ef4444']);
        out.cards.push(['Sof natija', `<span class="${inc - exp < 0 ? 'neg' : 'pos'}">${mln(inc - exp)}</span>`, 'kirim − chiqim', '#8b5cf6']);
      }
    }
    // bank hisoblari: «bankqoldiq» katagidan pastdagi nom/summa juftliklari
    let bi = -1, bc = -1; cf.forEach((r, i) => { const c = r.findIndex(x => String(x).replace(/\s/g, '').toLowerCase() === 'bankqoldiq'); if (c >= 0 && bi < 0) { bi = i; bc = c; } });
    if (bi >= 0) {
      const acc = []; for (const r of cf.slice(bi + 1)) { const l = String(r[bc - 1] || '').trim(), v = r[bc]; if (/^farq$/i.test(l)) break; if (l && v && NUM.test(v) && !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(l)) acc.push([l, num(v)]); }
      if (acc.length) out.cards.push(['Bank qoldig\'i', mln(acc.reduce((a, b) => a + b[1], 0)), acc.map(([l, v]) => `${esc(l)}: ${mln(v)}`).join(' · '), '#334155']);
    }
  }
  return out;
}

function setupCard(st) {
  return `<div class="card gs-setup"><h3 style="margin:0 0 6px">Moliya jadvali hali ulanmagan</h3>
    <p class="muted" style="margin:0 0 12px">Server jadvalni <b>faqat o'qiydi</b> — Google jadvalga hech narsa yozilmaydi. Bir martalik sozlash:</p>
    <ol class="gs-steps">
      <li>Google Cloud Console'da loyiha oching va <b>Google Sheets API</b>ni yoqing.</li>
      <li><b>Service account</b> (xizmat hisobi) yarating va unga <b>JSON kalit</b> yuklab oling.</li>
      <li>Moliya jadvalini xizmat hisobining e-pochtasiga (<code>…@….iam.gserviceaccount.com</code>) <b>«Ko'ruvchi»</b> qilib ulashing.</li>
      <li>Serverda (Railway → Variables) <code>GOOGLE_SA_JSON</code> = JSON kalit matni va <code>GSHEET_FINANCE_ID</code> = jadval ID'si qo'yiladi.</li>
    </ol>${st.error ? `<p class="neg" style="margin:10px 0 0">${esc(st.error)}</p>` : ''}</div>`;
}

export async function gsheetFinance(root) {
  root.innerHTML = '<div class="card"><div class="empty">Yuklanmoqda…</div></div>';
  let st = await api('/api/gsheet');
  const cache = {}; const P = { gid: null, q: '', shown: PAGE };
  const load = async gid => (cache[gid] ||= await api('/api/gsheet/' + gid));
  const byTitle = async () => { const o = {}; for (const s of st.sheets.filter(s => ['Rahbariyat_data', 'Cash Flow'].includes(s.title))) o[s.title] = (await load(s.gid)).rows; return o; };

  const head = () => `<div class="page-head"><h2>Moliya jadvali</h2><div class="sp"></div>
    ${st.configured ? `<span class="muted gs-sync" title="Server jadvalni har ${st.everyMin} daqiqada o'zi yangilaydi">${ico('refresh')} Yangilandi: <b>${when(st.syncedAt)}</b> · har ${st.everyMin} daq.</span><button class="btn" id="gsr">${ico('refresh')} Hozir yangilash</button>` : ''}</div>`;

  const grid = sh => {
    const q = P.q.toLowerCase();
    const rows = sh.rows.map((r, i) => [i + 1, r]).filter(([, r]) => !q || r.some(c => c.toLowerCase().includes(q)));
    const cols = Math.max(1, ...sh.rows.map(r => r.length));
    const body = rows.slice(0, P.shown).map(([n, r], k) => `<tr class="${!q && k === 0 ? 'gs-h' : ''}"><th class="gs-n">${n}</th>${Array.from({ length: cols }, (_, c) => { const v = r[c] || ''; const isN = v && NUM.test(v); return `<td class="${isN ? 'num' : ''}${isN && /^[-−]/.test(v) ? ' neg' : ''}" title="${v.length > 40 ? esc(v) : ''}">${esc(v.length > 140 ? v.slice(0, 140) + '…' : v)}</td>`; }).join('')}</tr>`).join('');
    return `<div class="gs-tools"><input type="search" id="gsq" placeholder="Shu listdan qidirish…" value="${esc(P.q)}"><span class="muted">${rows.length} qator${q ? ` (jami ${sh.rows.length})` : ''}</span></div>
      <div class="gs-wrap"><table class="gs-tbl"><tbody>${body || `<tr><td class="empty">${sh.rows.length ? 'Hech narsa topilmadi' : 'Bu list bo\'sh'}</td></tr>`}</tbody></table></div>
      ${rows.length > P.shown ? `<div style="text-align:center;margin-top:10px"><button class="btn" id="gsmore">Yana ${Math.min(PAGE, rows.length - P.shown)} qator ko'rsatish</button></div>` : ''}`;
  };

  const draw = async () => {
    if (!st.configured || !st.sheets.length) {
      root.innerHTML = head() + (st.configured ? `<div class="card"><p class="muted" style="margin:0">Jadval hali yuklanmagan. ${st.error ? `<span class="neg">${esc(st.error)}</span>` : 'Bir necha soniyadan keyin sahifani yangilang.'}</p></div>` : setupCard(st));
      return bind();
    }
    P.gid ??= (st.sheets.find(s => s.title === 'Dashboard') || st.sheets[0]).gid;
    const sm = summary(await byTitle()); const sh = await load(P.gid);
    root.innerHTML = head()
      + (st.error ? `<div class="card gs-err">${ico('alert')} Oxirgi yangilashda xato (${when(st.errorAt)}): ${esc(st.error)}. Ko'rsatilayotgan ma'lumot — ${when(st.syncedAt)} holatiga.</div>` : '')
      + (sm.cards.length ? `<div class="kpi-grid" style="margin-bottom:14px">${sm.cards.map(([t, v, sub, c]) => `<div class="card kpi" style="border-left:4px solid ${c}"><div class="top">${t}</div><div class="val" style="font-size:20px">${v}</div><small class="muted">${sub}</small></div>`).join('')}</div>` : '')
      + (sm.months.length ? `<div class="card" style="margin-bottom:14px"><h4 style="margin:0 0 8px">Oylar bo'yicha yig'im (reja bajarilishi)</h4>${barChart(sm.months, { max: 100, green: true })}</div>` : '')
      + `<div class="card"><div class="gs-tabs" role="tablist">${st.sheets.map(s => `<button type="button" role="tab" class="gs-tab ${s.gid === P.gid ? 'on' : ''}" aria-selected="${s.gid === P.gid}" data-gid="${s.gid}">${esc(s.title)}<small>${s.rowCount}</small></button>`).join('')}</div>${grid(sh)}</div>`;
    bind(sh);
  };
  const bind = sh => {
    const r = root.querySelector('#gsr');
    if (r) r.onclick = async () => { r.disabled = true; try { st = await api('/api/gsheet/sync', 'POST'); for (const k in cache) delete cache[k]; toast('Moliya jadvali yangilandi', 'ok'); await draw(); } catch (e) { toast(e.message, 'err'); r.disabled = false; } };
    root.querySelectorAll('[data-gid]').forEach(b => b.onclick = () => { P.gid = Number(b.dataset.gid); P.q = ''; P.shown = PAGE; draw(); });
    const q = root.querySelector('#gsq'); if (q && sh) q.oninput = () => { P.q = q.value; P.shown = PAGE; const pos = q.selectionStart; draw().then(() => { const n = root.querySelector('#gsq'); n.focus(); n.setSelectionRange(pos, pos); }); };
    const m = root.querySelector('#gsmore'); if (m) m.onclick = () => { P.shown += PAGE; draw(); };
  };
  await draw();
}
