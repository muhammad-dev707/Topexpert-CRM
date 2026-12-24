// Moliya jadvalini (Google Sheets) saytga tortish — FAQAT O'QISH.
// Server Google xizmat hisobi (service account) bilan «spreadsheets.readonly» huquqida kiradi:
// jadvalga hech narsa yozilmaydi, o'zgartirilmaydi. Ma'lumot bazada keshlanadi va har N daqiqada yangilanadi.
// Sozlash (.env): GOOGLE_SA_JSON — xizmat hisobi JSON kaliti (to'g'ridan-to'g'ri yoki base64),
//                 GSHEET_FINANCE_ID — jadval ID'si, GSHEET_SYNC_MIN — yangilash oralig'i (daqiqa, standart 5).
'use strict';
import crypto from 'crypto';

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const b64u = b => Buffer.from(b).toString('base64url');

function readKey(raw) {
  raw = String(raw || '').trim(); if (!raw) return null;
  let txt = raw;
  if (!raw.startsWith('{')) { try { txt = Buffer.from(raw, 'base64').toString('utf8'); } catch { return null; } }
  try { const k = JSON.parse(txt); return k.client_email && k.private_key ? k : null; } catch { return null; }
}

function createSync({ db, env = process.env, fetchFn = fetch, log = console, onSynced = null as null | ((sheetByTitle: (t: string) => string[][] | null) => void) }) {
  db.exec(`CREATE TABLE IF NOT EXISTS gsheet_cache (gid INTEGER PRIMARY KEY, idx INTEGER, title TEXT, rows TEXT, updated TEXT);
           CREATE TABLE IF NOT EXISTS gsheet_meta (k TEXT PRIMARY KEY, v TEXT);`);
  const key = readKey(env.GOOGLE_SA_JSON);
  const sheetId = String(env.GSHEET_FINANCE_ID || '').trim();
  const everyMin = Math.max(1, Number(env.GSHEET_SYNC_MIN) || 5);
  const meta = k => db.prepare('SELECT v FROM gsheet_meta WHERE k = ?').get(k)?.v || '';
  const setMeta = (k, v) => db.prepare('INSERT OR REPLACE INTO gsheet_meta(k, v) VALUES(?, ?)').run(k, String(v ?? ''));
  let token = null, tokenExp = 0, running = null, lastRun = 0;

  async function accessToken() {
    if (token && Date.now() < tokenExp - 60e3) return token;
    const now = Math.floor(Date.now() / 1000);
    const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = b64u(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
    const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + claim), key.private_key).toString('base64url');
    const r = await fetchFn('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claim + '.' + sig }) });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) throw new Error('Google kirish xatosi: ' + (j.error_description || j.error || r.status));
    token = j.access_token; tokenExp = Date.now() + (j.expires_in || 3600) * 1000; return token;
  }
  const gget = async url => {
    const r = await fetchFn(url, { headers: { Authorization: 'Bearer ' + await accessToken() } });
    const j: any = await r.json().catch(() => ({}));
    if (r.status === 403 || r.status === 404) throw new Error(`Jadvalga ruxsat yo'q — jadvalni ${key.client_email} manziliga «Ko'ruvchi» qilib ulashing`);
    if (!r.ok) throw new Error('Google Sheets xatosi: ' + (j.error?.message || r.status));
    return j;
  };

  async function syncNow() {
    if (!key || !sheetId) throw new Error('Sozlanmagan: GOOGLE_SA_JSON va GSHEET_FINANCE_ID kerak');
    if (running) return running;
    running = (async () => {
      lastRun = Date.now();
      try {
        const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}`;
        const info = await gget(base + '?fields=properties.title,sheets.properties(sheetId,title,index,hidden)');
        const sheets = (info.sheets || []).map(s => s.properties).filter(p => !p.hidden);
        const qs = sheets.map(p => 'ranges=' + encodeURIComponent(`'${p.title.replace(/'/g, "''")}'`)).join('&');
        const vals = await gget(`${base}/values:batchGet?${qs}&valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS`);
        const now = new Date().toISOString();
        db.exec('BEGIN');
        try {
          db.exec('DELETE FROM gsheet_cache');
          const ins = db.prepare('INSERT INTO gsheet_cache(gid, idx, title, rows, updated) VALUES(?, ?, ?, ?, ?)');
          sheets.forEach((p, i) => ins.run(p.sheetId, p.index ?? i, p.title, JSON.stringify(trim(vals.valueRanges?.[i]?.values || [])), now));
          setMeta('title', info.properties?.title || ''); setMeta('syncedAt', now); setMeta('error', '');
          db.exec('COMMIT');
        } catch (e) { db.exec('ROLLBACK'); throw e; }
        // jadval saqlangach — moliya bo'limlariga tarqatish (xatosi jadval yangilanishini to'xtatmaydi)
        if (onSynced) try { onSynced(t => { const r = db.prepare('SELECT rows FROM gsheet_cache WHERE title = ?').get(t); return r ? JSON.parse(r.rows) : null; }); } catch (e) { log.error('Moliya jadvalini tarqatish:', e.message); setMeta('ledgerError', e.message); }
        return { ok: true, syncedAt: now, sheets: sheets.length };
      } catch (e) { setMeta('error', e.message); setMeta('errorAt', new Date().toISOString()); throw e; }
      finally { running = null; }
    })();
    return running;
  }
  // bo'sh qator/ustunlarning oxirini kesish (jadvalda 50 ming bo'sh qator bo'lishi mumkin)
  function trim(rows) {
    rows = rows.map(r => { const a = r.map(v => String(v ?? '').trim()); while (a.length && !a[a.length - 1]) a.pop(); return a; });
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    return rows;
  }

  function start() {
    if (!key || !sheetId) { if (env.GOOGLE_SA_JSON && !key) log.error('GOOGLE_SA_JSON noto\'g\'ri (JSON kalit emas)'); return; }
    const tick = () => syncNow().then(r => log.log(`Moliya jadvali yangilandi: ${r.sheets} list`)).catch(e => log.error('Moliya jadvali:', e.message));
    setTimeout(tick, 5000); setInterval(tick, everyMin * 60e3).unref?.();
  }
  const status = () => ({ configured: !!(key && sheetId), account: key?.client_email || '', title: meta('title'), syncedAt: meta('syncedAt'), error: meta('error'), errorAt: meta('errorAt'), everyMin,
    ledger: (() => { try { return JSON.parse(meta('ledger') || 'null'); } catch { return null; } })(), ledgerError: meta('ledgerError'),
    sheets: db.prepare('SELECT gid, title, rows FROM gsheet_cache ORDER BY idx').all().map(s => { const r = JSON.parse(s.rows); return { gid: s.gid, title: s.title, rowCount: r.length }; }) });
  const sheet = gid => { const s = db.prepare('SELECT gid, title, rows, updated FROM gsheet_cache WHERE gid = ?').get(Number(gid)); return s ? { gid: s.gid, title: s.title, updated: s.updated, rows: JSON.parse(s.rows) } : null; };
  const canManual = () => Date.now() - lastRun > 20e3;
  return { start, syncNow, status, sheet, canManual, setMeta };
}

export { createSync, readKey };
