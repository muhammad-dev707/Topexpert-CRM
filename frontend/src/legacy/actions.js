import { op, numOf, fmtMoney, balanceSubgroups, studyMonths, MONTHS, semesters, currentSem, discMonth, groupPrice, S, esc, modal, formHTML, readForm, save, archive, toast, by, nameOf, todayISO, som, money, groupStudents, studentGroups, optionsOf, confirmBox, ico } from './core.js';

// To'lov qabul qilish
export function payModal({ studentId, groupId, after } = {}) {
  const fields = [
    { key: 'studentId', label: 'Talaba', type: 'select', ref: 'students', refLabel: 'fullname', required: true },
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups' },
    { key: 'amount', label: 'Summa', type: 'money', required: true },
    { key: 'methodId', label: "To'lov usuli", type: 'select', ref: 'paymentTypes', required: true },
    { key: 'date', label: 'Sana', type: 'date', default: todayISO() },
    { key: 'forMonth', label: "Qaysi oy uchun (summa avval shu oyga yoziladi)", type: 'select', options: [] },
    { key: 'comment', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: "To'lov qilish", body: formHTML(fields, { studentId, groupId, date: todayISO(), methodId: S.data.paymentTypes[0]?.id }),
    onMount: ov => {
      const ss = ov.querySelector('[name=studentId]'), gg = ov.querySelector('[name=groupId]');
      const fill = () => { const sid = Number(ss.value); const gs = sid ? studentGroups(sid).map(e => e.group) : S.data.groups; const cur = gg.value; gg.innerHTML = '<option value="">Tanlang...</option>' + gs.map(g => `<option value="${g.id}" ${String(g.id) === String(cur || groupId) ? 'selected' : ''}>${esc(g.name)}</option>`).join(''); };
      ss.onchange = () => { fill(); fillM(); };
      // «Qaysi oy uchun»: guruhning o'qish oylari; odatda — to'lov sanasining oyi (kunidan qat'i nazar)
      const ms = ov.querySelector('[name=forMonth]'), dt = ov.querySelector('[name=date]'); let touched = false;
      const fillM = () => { const g = by('groups', Number(gg.value)) || studentGroups(Number(ss.value))[0]?.group; const list = g ? studyMonths(g) : []; const want = touched ? ms.value : String(dt.value || todayISO()).slice(0, 7);
        const opts = list.length ? list : [want]; ms.innerHTML = opts.map(m => `<option value="${m}" ${m === want ? 'selected' : ''}>${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</option>`).join(''); if (!opts.includes(want)) ms.value = want < opts[0] ? opts[0] : opts[opts.length - 1]; };
      gg.addEventListener('change', fillM); dt.addEventListener('change', () => { if (!touched) fillM(); }); ms.addEventListener('change', () => (touched = true)); fillM();
      const amt = ov.querySelector('[name=amount]'), hint = document.createElement('small'); hint.className = 'muted fld-hint'; amt.after(hint);
      const showDebt = () => { const b = by('students', Number(ss.value))?.balance; hint.innerHTML = b < 0 ? `Joriy qarz: <b class="neg">${money(-b)} so'm</b>` : ''; }; ss.addEventListener('change', showDebt); showDebt();
    },
    onOk: async ov => {
      const d = readForm(ov, fields); if (d.amount <= 0) throw new Error("Summa 0 dan katta bo'lishi kerak");
      await op('pay', d); // to'lov va balans serverda bitta tranzaksiyada
      toast("To'lov qabul qilindi", 'ok'); await after?.();
    } });
}
export async function revertPayment(p) {
  await op('revertPayment', { id: p.id });
}

// Chegirma
// Chegirma: summa (oyiga) yoki foiz; muddati — oylik (bir oy), semestr tugaguncha (joriy semestr) yoki yillik (o'quv yili oxirigacha)
const mLabel = m => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const PERIODS = { month: 'Oylik (bir oy)', semester: 'Semestr tugaguncha', year: "Yillik (o'quv yili oxirigacha)" };
export function discountModal({ studentId, groupId, after } = {}) {
  const st = { sid: studentId ? Number(studentId) : null, gid: groupId ? Number(groupId) : null, kind: 'sum', period: 'month', start: '' };
  const sem = semesters()[currentSem() - 1] || {}, semEnd = String(sem.to || '').slice(0, 7);
  const ens = () => st.sid ? S.data.enrollments.filter(e => e.studentId === st.sid && e.status !== 'Sinov' && by('groups', e.groupId)) : [];
  const stuOpts = groupId ? S.data.enrollments.filter(e => e.groupId === Number(groupId) && e.status !== 'Sinov').map(e => by('students', e.studentId)).filter(Boolean) : S.data.students;
  const cats = S.data.discountCategories || [];
  const body = `<div class="form-grid">
    ${studentId ? '' : `<div class="fld"><label>Talaba *</label><select data-k="sid"><option value="">— tanlang —</option>${stuOpts.map(x => `<option value="${x.id}">${esc(x.fullname)}</option>`).join('')}</select></div>`}
    <div class="fld"><label>Guruh *</label><select data-k="gid"></select></div>
    <div class="fld"><label>Chegirma turi (sabab)</label><select data-k="cat"><option value="">—</option>${cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
    <div class="fld" style="grid-column:1/-1"><label>Chegirma qanday kiritiladi</label><div class="seg" data-seg="kind"><button type="button" data-v="sum" class="active">Summa (so'm)</button><button type="button" data-v="percent">Foiz (%)</button></div></div>
    <div class="fld"><label data-vlab>Chegirma summasi (oyiga, so'm) *</label><input type="text" inputmode="numeric" autocomplete="off" data-money data-k="value" placeholder="masalan 500 000"></div>
    <div class="fld"><label>Qaysi oydan boshlab</label><select data-k="start"></select></div>
    <div class="fld" style="grid-column:1/-1"><label>Amal qilish muddati</label><div class="seg" data-seg="period">${Object.entries(PERIODS).map(([k, l]) => `<button type="button" data-v="${k}" class="${k === 'month' ? 'active' : ''}">${l}</button>`).join('')}</div></div>
    <div class="fld" style="grid-column:1/-1"><label>Izoh</label><textarea data-k="note" rows="2"></textarea></div>
  </div><div class="disc-prev" data-prev></div>`;
  modal({ title: 'Chegirma qo\'shish', size: 'lg', body, okText: 'Chegirma berish',
    onMount: ov => {
      const q = k => ov.querySelector(`[data-k="${k}"]`);
      const months = () => { const e = ens().find(x => x.groupId === st.gid); return e ? studyMonths(by('groups', e.groupId)) : []; };
      const fillGroups = () => { const es = ens(); if (!es.some(e => e.groupId === st.gid)) st.gid = es[0]?.groupId || null; q('gid').innerHTML = es.length ? es.map(e => `<option value="${e.groupId}" ${e.groupId === st.gid ? 'selected' : ''}>${esc(by('groups', e.groupId).name)}</option>`).join('') : '<option value="">— faol guruhi yo\'q —</option>'; fillMonths(); };
      const fillMonths = () => { const ms = months(), cur = todayISO().slice(0, 7); if (!ms.includes(st.start)) st.start = ms.find(m => m >= cur) || ms[ms.length - 1] || ''; q('start').innerHTML = ms.map(m => `<option value="${m}" ${m === st.start ? 'selected' : ''}>${mLabel(m)}</option>`).join(''); prev(); };
      const calc = () => {
        const e = ens().find(x => x.groupId === st.gid); if (!e) return null;
        const g = by('groups', e.groupId), ms = months(), monthly = e.monthlyPrice != null ? Number(e.monthlyPrice) : groupPrice(g), v = numOf(q('value').value);
        const until = st.period === 'month' ? st.start : st.period === 'year' ? ms[ms.length - 1] : (semEnd || st.start);
        const per = st.kind === 'percent' ? Math.round(monthly * Math.min(100, v) / 100) : Math.min(v, monthly);
        const rows = ms.filter(m => m >= st.start && m <= until).map(m => { const left = Math.max(0, monthly - discMonth(st.sid, st.gid, m)); return { m, a: Math.min(per, left), left }; });
        return { monthly, per, rows, until, total: rows.reduce((x, r) => x + r.a, 0) };
      };
      const prev = () => {
        const c = calc(), el = ov.querySelector('[data-prev]');
        if (!c) return el.innerHTML = '<div class="muted">Talaba va guruhni tanlang</div>';
        el.innerHTML = `<div class="stat-row"><div class="stat"><small>Oylik to'lov</small><b>${money(c.monthly)}</b></div><div class="stat"><small>Chegirma (oyiga)</small><b class="pos">${money(c.per)}</b></div><div class="stat"><small>Chegirmadan keyin oyiga</small><b>${money(Math.max(0, c.monthly - c.per))}</b></div><div class="stat"><small>Jami chegirma (${c.rows.length} oy)</small><b class="pos">${money(c.total)}</b></div></div>`
          + (c.rows.length ? `<div class="muted" style="font-size:12.5px;margin-top:8px">Oylar: ${c.rows.map(r => `${mLabel(r.m)}${r.a < c.per ? ` <small>(${r.a ? money(r.a) : 'to\'liq chegirilgan'})</small>` : ''}`).join(', ')}${st.period === 'semester' ? ` · ${currentSem()}-semestr ${sem.to ? fdateS(sem.to) : ''} gacha` : ''}</div>` : '<div class="muted" style="margin-top:8px">Tanlangan muddatda o\'qish oyi yo\'q</div>');
      };
      const fdateS = d => d.split('-').reverse().join('.');
      ov.querySelectorAll('[data-seg]').forEach(sg => sg.querySelectorAll('button').forEach(b => b.onclick = () => { sg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); st[sg.dataset.seg] = b.dataset.v; if (sg.dataset.seg === 'kind') { ov.querySelector('[data-vlab]').textContent = st.kind === 'percent' ? 'Chegirma foizi (%) *' : "Chegirma summasi (oyiga, so'm) *"; q('value').placeholder = st.kind === 'percent' ? 'masalan 10 yoki 15' : 'masalan 500 000'; if (st.kind === 'percent') { q('value').removeAttribute('data-money'); q('value').value = String(numOf(q('value').value) || '').slice(0, 3); } else { q('value').setAttribute('data-money', ''); q('value').value = fmtMoney(q('value').value); } } prev(); }));
      q('sid')?.addEventListener('change', e => { st.sid = Number(e.target.value) || null; fillGroups(); });
      q('gid').onchange = e => { st.gid = Number(e.target.value) || null; fillMonths(); };
      q('start').onchange = e => { st.start = e.target.value; prev(); };
      q('value').oninput = prev;
      q('cat').onchange = e => { const c = by('discountCategories', e.target.value); if (c?.amount && !q('value').value) { q('value').value = st.kind === 'percent' ? c.amount : fmtMoney(c.amount); prev(); } };
      ov._calc = calc; fillGroups();
    },
    onOk: async ov => {
      const c = ov._calc(); const v = numOf(ov.querySelector('[data-k="value"]').value);
      if (!st.sid) throw new Error('Talabani tanlang'); if (!c) throw new Error('Guruhni tanlang');
      if (!(v > 0)) throw new Error('Chegirma miqdorini kiriting'); if (st.kind === 'percent' && v > 100) throw new Error("Foiz 100 dan oshmasin");
      if (!c.total) throw new Error("Tanlangan oylar uchun chegirma qolmagan");
      await op('discount', { studentId: st.sid, groupId: st.gid, categoryId: ov.querySelector('[data-k="cat"]').value || null, kind: st.kind, value: v, period: st.period, startMonth: st.start, untilMonth: c.until, note: ov.querySelector('[data-k="note"]').value });
      toast(`Chegirma berildi: ${money(c.total)}`, 'ok'); await after?.();
    } });
}
// Chegirmalar jadvali (talaba va guruh sahifalari uchun)
export const discountCols = ({ student = false } = {}) => [
  ...(student ? [{ label: 'Talaba', render: d => esc(nameOf('students', d.studentId, 'fullname')) }] : []),
  { label: 'Guruh', render: d => esc(nameOf('groups', d.groupId)) },
  { label: 'Tur', render: d => d.categoryId ? esc(nameOf('discountCategories', d.categoryId)) : '<span class="muted">—</span>' },
  { label: 'Chegirma', render: d => d.kind === 'percent' ? `<b>${d.value}%</b>` : d.kind === 'sum' ? `<b>${money(d.value)}</b> <small class="muted">/ oy</small>` : `<b>${money(d.amount)}</b> <small class="muted">bir martalik</small>` },
  { label: 'Muddat', render: d => d.period ? `${PERIODS[d.period]}<br><small class="muted">${mLabel(d.from.slice(0, 7))}${d.to && d.to !== d.from ? ' — ' + mLabel(d.to.slice(0, 7)) : ''}</small>` : `${d.from || '—'}${d.to ? ' — ' + d.to : ''}` },
  { label: 'Jami', num: true, render: d => `<b class="pos">${money(d.amount)}</b>` },
  { label: 'Izoh', render: d => esc(d.note || '') },
  { label: '', render: d => `<button class="btn sm" data-ddel="${d.id}" title="Chegirmani bekor qilish">${ico('trash')}</button>` },
];
export const bindDiscountDel = (root, after) => root.querySelectorAll('[data-ddel]').forEach(b => b.onclick = () => confirmBox("Chegirma bekor qilinadi: o'tgan oylar uchun berilgan summa balansdan qaytarib olinadi, keyingi oylar to'liq narxda yechiladi", async () => { await op('removeDiscount', { id: Number(b.dataset.ddel) }); toast('Chegirma bekor qilindi', 'ok'); await after?.(); }));

// Talabani guruhga qo'shish
export function addToGroupModal({ studentId, groupId, after, status = 'Aktiv' } = {}) {
  // Bir vaqtda bir nechta talaba: qidiruvli ro'yxatdan belgilanadi
  const fields = [
    { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
    { key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }], default: 'Aktiv' },
    { key: 'joinedAt', label: "Guruhga qo'shilgan sana", type: 'date', default: todayISO() },
    { key: 'startDate', label: 'Boshlanish sanasi', type: 'date', default: todayISO() },
  ];
  const picked = new Set(studentId ? [Number(studentId)] : []);
  const inGroup = gid => new Set(S.data.enrollments.filter(e => e.groupId === gid).map(e => e.studentId));
  const picker = `<div class="fld full"><label>Talabalar * <span class="muted" data-cnt></span></label>
    <div class="pick"><div class="pick-head"><input data-pq placeholder="Ism yoki telefon bo'yicha qidirish..." autocomplete="off"><label class="pick-all"><input type="checkbox" data-pall> Ko'ringanlarni belgilash</label></div><div class="pick-list" data-plist></div></div></div>`;
  modal({ title: "Guruhga qo'shish", body: picker + formHTML(fields, { groupId, status, joinedAt: todayISO(), startDate: todayISO() }),
    onMount: ov => {
      const q = ov.querySelector('[data-pq]'), list = ov.querySelector('[data-plist]'), all = ov.querySelector('[data-pall]'), cnt = ov.querySelector('[data-cnt]'), gsel = ov.querySelector('[name=groupId]');
      const draw = () => {
        const busy = inGroup(Number(gsel.value)); busy.forEach(id => picked.delete(id));
        const t = q.value.trim().toLowerCase();
        const rows = S.data.students.filter(x => !t || String(x.fullname || '').toLowerCase().includes(t) || String(x.phone || '').replace(/\D/g, '').includes(t.replace(/\D/g, '') || '\u0000'))
          .sort((a, b) => (picked.has(b.id) - picked.has(a.id)) || String(a.fullname).localeCompare(String(b.fullname)));
        list.innerHTML = rows.slice(0, 300).map(x => { const b = busy.has(x.id); return `<label class="pick-row${b ? ' off' : ''}"><input type="checkbox" value="${x.id}" ${picked.has(x.id) ? 'checked' : ''} ${b ? 'disabled' : ''}><span>${esc(x.fullname)}</span><small class="muted">${b ? 'guruhda bor' : esc(x.phone || '')}</small></label>`; }).join('') || '<div class="muted" style="padding:10px">Topilmadi</div>';
        const free = [...list.querySelectorAll('input:not(:disabled)')];
        all.checked = free.length > 0 && free.every(i => i.checked);
        cnt.textContent = picked.size ? `— tanlandi: ${picked.size}` : '';
      };
      list.addEventListener('change', e => { const i = e.target; if (i.type !== 'checkbox') return; i.checked ? picked.add(Number(i.value)) : picked.delete(Number(i.value)); draw(); });
      all.addEventListener('change', () => { list.querySelectorAll('input:not(:disabled)').forEach(i => all.checked ? picked.add(Number(i.value)) : picked.delete(Number(i.value))); draw(); });
      q.addEventListener('input', draw); gsel.addEventListener('change', draw); draw(); q.focus();
    },
    onOk: async ov => {
      const d = readForm(ov, fields);
      const ids = [...picked].filter(id => !inGroup(d.groupId).has(id));
      if (!ids.length) throw new Error('Kamida bitta talabani belgilang');
      const g = by('groups', d.groupId); const room = by('rooms', g.roomId);
      if (room && groupStudents(g.id).length + ids.length > room.capacity) throw new Error(`Xona sig'imi (${room.capacity}) yetmaydi: bo'sh joy ${Math.max(0, room.capacity - groupStudents(g.id).length)} ta`);
      const enroll = async (sid, c) => {
        // shartnoma bo'lsa — oylik to'lov = yillik shartnoma summasi (chegirma bilan) / 10
        const body = { ...d, studentId: sid };
        await op('enroll', c ? { ...body, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) } : body); // yozilish + oylik narx yechilishi serverda
      };
      // «O'qimoqda» — har bir talabaga shartnoma: oynalar ketma-ket ochiladi
      if (d.status === 'Aktiv') {
        const { contractModal } = await import('./contracts.js');
        const next = i => contractModal({ studentId: ids[i], groupId: d.groupId, title: ids.length > 1 ? `O'qishga qabul — shartnoma (${i + 1}/${ids.length})` : undefined,
          onSave: async c => { await enroll(ids[i], c); await balanceSubgroups(g.id); toast(`${nameOf('students', ids[i], 'fullname')} guruhga qo'shildi`, 'ok'); },
          after: async () => { if (i + 1 < ids.length) next(i + 1); else await after?.(); } });
        next(0); return;
      }
      // «Sinov darsida» — shartnomasiz, hammasi birdaniga
      let ok = 0; const errs = [];
      for (const sid of ids) { try { await enroll(sid); ok++; } catch (e) { errs.push(`${nameOf('students', sid, 'fullname')}: ${e.message}`); } }
      if (ok) { await balanceSubgroups(g.id); toast(`${ok} ta talaba guruhga qo'shildi`, 'ok'); }
      if (errs.length) toast(errs.join('; '), 'err');
      await after?.();
    } });
}

// Guruhdan chiqarish
export function removeFromGroup(enr, after) {
  const fields = [{ key: 'reason', label: 'Sabab', type: 'select', options: S.data.reasons.filter(r => r.kind === 'removal').map(r => r.name) }, { key: 'note', label: 'Izoh', type: 'textarea' }];
  modal({ title: 'Guruhdan chiqarish', size: 'sm', okText: 'Chiqarish', body: `<p class="muted">${esc(nameOf('students', enr.studentId, 'fullname'))} — ${esc(nameOf('groups', enr.groupId))}</p>` + formHTML(fields),
    onOk: async ov => { const d = readForm(ov, fields); await save('removals', { ...d, studentId: enr.studentId, groupId: enr.groupId, status: enr.status, by: S.user.fullname, date: todayISO() }); await archive('enrollments', enr.id); toast('Guruhdan chiqarildi'); await after?.(); } });
}

// Tanga / kristal
export function coinsModal(studentId, after) {
  const fields = [
    { key: 'reasonId', label: 'Sabab', type: 'select', ref: 'coinReasons' },
    { key: 'coins', label: 'Tanga (manfiy bo\'lishi mumkin)', type: 'number', default: 0 },
    { key: 'crystals', label: 'Kristall', type: 'number', default: 0 },
    { key: 'note', label: 'Izoh', type: 'textarea' },
  ];
  modal({ title: 'Tanga / Kristall', size: 'sm', body: formHTML(fields, { coins: 0, crystals: 0 }),
    onMount: ov => { ov.querySelector('[name=reasonId]').onchange = e => { const r = by('coinReasons', e.target.value); if (r) { ov.querySelector('[name=coins]').value = r.coins; ov.querySelector('[name=crystals]').value = r.crystals; } }; },
    onOk: async ov => { const d = readForm(ov, fields); await op('coins', { ...d, studentId }); toast('Saqlandi', 'ok'); await after?.(); } });
}

export const statusBadge = s => `<span class="badge ${s === 'Aktiv' ? 'pri' : s === 'Sinov' ? 'info' : s === 'Muzlatilgan' ? 'warn' : ''}">${esc(s)}</span>`;
export const balHTML = b => `<span class="${b < 0 ? 'neg' : 'pos'}">${money(b)}</span>`;
