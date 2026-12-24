// Google Sheets'dan o'quvchilarni bir martalik import qilish (9-baza o'quvchilar ORG jadvali).
// Har bir list nomi (201/26, 202/26, ...) o'quvchiga teg bo'lib qo'yiladi, D ustundagi raqam bo'yicha guruhga qo'shiladi,
// ota-ona telefoni bo'sh bo'lsa «0» yoziladi. O'quvchi JSHSHIR (PINFL) bo'yicha topiladi, topilmasa — yangi yoziladi.
// Ma'lumot to'g'ridan-to'g'ri Google'dan olinadi (repoda shaxsiy ma'lumot saqlanmaydi).
'use strict';

const SHEET_ID = '1zNHjwfVoI4FuNvOgnXrL55aJ0iThpl-JFQazamrYef4';
const LISTS = [['201/26', 0], ['202/26', 876954716], ['203/26', 1496428209], ['204/26', 1750907083], ['205/26', 414738632],
  ['206/26', 1706356097], ['207/26', 965834386], ['208/26', 905994329], ['209/26', 437263846]];

function parseCsv(t) {
  const rows = []; let r = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; } else if (c !== '\r') f += c;
  }
  if (f || r.length) { r.push(f); rows.push(r); }
  return rows;
}
const NATION: [RegExp, string][] = [[/УЗБЕК/, "O'zbek"], [/РУС/, 'Rus'], [/ТАТАР/, 'Tatar'], [/ТАДЖИК|ТОЖИК/, 'Tojik'], [/КАЗАХ|ҚОЗОҚ|КОЗОК/, 'Qozoq'], [/КОРЕ/, 'Koreys'], [/КИРГИЗ|ҚИРҒИЗ/, "Qirg'iz"], [/ТУРКМЕН/, 'Turkman'], [/КАРАКАЛПАК|ҚОРАҚАЛПОҚ/, 'Qoraqalpoq']];
const nationOf = s => { s = String(s || '').toUpperCase().trim(); if (!s) return ''; const m = NATION.find(([re]) => re.test(s)); return m ? m[1] : 'Boshqa'; };
const isoDate = s => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const clean = s => String(s ?? '').trim();

async function fetchLists(fetchFn = fetch) {
  const out = [];
  for (const [title, gid] of LISTS) {
    const r = await fetchFn(`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`);
    if (!r.ok) throw new Error(`${title} listi yuklanmadi: HTTP ${r.status}`);
    const rows = parseCsv(await r.text());
    for (const c of rows.slice(1)) {
      if (!clean(c[2]) || !/^\d{14}$/.test(clean(c[4]))) continue;
      const d = clean(c[3]); const num = (/^(\d+)/.exec(d) || [])[1] || '';
      out.push({
        list: title, groupNum: num, removed: /o.chirilgan/i.test(d), left: /chetlash/i.test(clean(c[19])), status: clean(c[19]),
        st: {
          fullname: clean(c[2]), pinfl: clean(c[4]), passport: clean(c[5]), birth: isoDate(c[6]), phone: clean(c[7]), parentPhone: clean(c[8]),
          gender: clean(c[9]), nation: nationOf(c[10]), region: clean(c[11]), district: clean(c[12]), mahalla: clean(c[13]), address: clean(c[14]),
          curRegion: clean(c[15]), curDistrict: clean(c[16]), curAddress: clean(c[17]), school: clean(c[18]), emisId: clean(c[1]),
        },
      });
    }
  }
  return out;
}

// h: { list(col) → yozuvlar, add(col, d), put(col, rec), tx(fn), month: 'YYYY-MM', groupPrice(g) }
function apply(rows, h, { dry }) {
  const R: Record<string, any> = { rows: rows.length, found: 0, created: 0, phoneSet: 0, tagged: 0, enrolled: 0, alreadyIn: 0, skippedRemoved: [], skippedLeft: [], otherGroup: [], noGroup: [], tagsCreated: [] };
  const run = () => {
    const tags = h.list('tags'); const groups = h.list('groups'); const students = h.list('students'); const ens = h.list('enrollments');
    const byPinfl = new Map<any, any>(students.filter(s => s.pinfl).map(s => [String(s.pinfl).trim(), s]));
    const tagId = name => { let t = tags.find(x => x.name === name); if (!t) { R.tagsCreated.push(name); t = dry ? { id: -tags.length - 1, name } : h.add('tags', { name, type: 'Talaba' }); tags.push(t); } return t.id; };
    const groupByNum = n => { const ex = groups.find(g => String(g.name).trim() === n); if (ex) return ex; const re = new RegExp('^' + n + '(?!\\d)'); const c = groups.filter(g => re.test(String(g.name).trim()) && !g.archived); return c.length === 1 ? c[0] : null; };
    R.crmGroups = groups.map(g => String(g.name).trim()); R.crmStudents = students.length; R.crmTags = tags.map(t => t.name);
    const groupNums = new Set<any>(rows.map(r => r.groupNum).filter(Boolean));
    for (const r of rows) {
      const tid = tagId(r.list);
      let s = byPinfl.get(r.st.pinfl);
      if (s) {
        R.found++;
        const upd = { ...s }; let ch = false;
        if (!clean(s.parentPhone)) { upd.parentPhone = '0'; ch = true; R.phoneSet++; }
        if (!clean(s.motherPhone)) { upd.motherPhone = '0'; ch = true; }
        const tg = (s.tags || []).map(Number); if (!tg.includes(Number(tid))) { upd.tags = [...tg, tid]; ch = true; R.tagged++; }
        if (ch && !dry) s = h.put('students', upd); else if (ch) s = upd;
      } else {
        R.created++; R.phoneSet++; R.tagged++;
        const d = { ...r.st, parentPhone: r.st.parentPhone || '0', motherPhone: '0', tags: [tid], course: 1, groupName: r.groupNum, source: "Google Sheets: 9-baza o'quvchilar" };
        s = dry ? { id: -1, ...d } : h.add('students', d);
        if (!dry) byPinfl.set(r.st.pinfl, s);
      }
      // guruh
      if (!r.groupNum) { R.noGroup.push(`${r.list} ${r.st.fullname}`); continue; }
      if (r.removed || r.left) { (r.left ? R.skippedLeft : R.skippedRemoved).push(`${r.list} ${r.st.fullname} (${r.groupNum}${r.removed ? ", o'chirilgan" : ''}${r.left ? ', chetlashgan' : ''})`); continue; }
      const g = groupByNum(r.groupNum); if (!g) { R.noGroup.push(`${r.list} ${r.st.fullname}: ${r.groupNum}-guruh CRM'da yo'q`); continue; }
      const mine = ens.filter(e => e.studentId === s.id);
      if (mine.some(e => e.groupId === g.id)) { R.alreadyIn++; continue; }
      const other = mine.filter(e => e.status === 'Aktiv').map(e => groups.find(x => x.id === e.groupId)).filter(x => x && groupNums.has(String(x.name).trim()));
      if (other.length) { R.otherGroup.push(`${r.list} ${r.st.fullname}: jadvalda ${r.groupNum}, CRM'da ${other.map(x => x.name).join(', ')}`); continue; }
      R.enrolled++;
      if (!dry) ens.push(h.add('enrollments', { studentId: s.id, groupId: g.id, joinedAt: g.startDate || h.month + '-01', startDate: g.startDate || h.month + '-01', status: 'Aktiv', chargedMonth: h.month, monthlyPrice: h.groupPrice(g), score: {}, sub: {}, note: 'Google Sheets importi (balansdan yechilmadi)' }));
    }
  };
  if (dry) run(); else h.tx(run);
  return R;
}

export { fetchLists, apply, parseCsv, nationOf, isoDate, LISTS };
