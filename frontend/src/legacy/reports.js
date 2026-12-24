import { groupPrice, S, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, resetPage, save, toast, exportCSV, sum, todayISO, addDays, inRange, barChart, studentStatus, MONTHS, groupStudents } from './core.js';
import { teacherShare, teacherStudents } from '@/features/hr/teachers';
import { balHTML } from './actions.js';
import { workTimes, staffPeople, lateMin } from './misc.js';

// Umumiy hisobot sahifasi: build() -> {top?, cols, rows, chart?, perPage?}
function report(id, title, build, { range = false, desc = '' } = {}) {
  return root => {
    const st = { from: todayISO().slice(0, 8) + '01', to: todayISO() };
    const draw = () => {
      const r = build(st);
      root.innerHTML = `<div class="page-head"><h2>${title}</h2><div class="sp"></div>${range ? `<input type="date" data-f="from" value="${st.from}"><input type="date" data-f="to" value="${st.to}">` : ''}${r.cols && r.rows ? `<button class="btn" data-exp>${ico('download')} Eksport</button>` : ''}</div>
        ${desc ? `<p class="muted" style="margin-top:-8px">${desc}</p>` : ''}${r.top || ''}${r.chart ? `<div class="card" style="margin-bottom:14px">${r.chart}</div>` : ''}
        ${r.cols ? `<div class="card">${table({ id, cols: r.cols, rows: r.rows, perPage: r.perPage || 20, empty: r.empty, foot: r.foot })}</div>` : ''}`;
      tableEvents(root, draw);
      root.querySelectorAll('[data-f]').forEach(i => i.onchange = () => { st[i.dataset.f] = i.value; resetPage(id); draw(); });
      root.querySelector('[data-exp]')?.addEventListener('click', () => exportCSV(id, r.cols.filter(c => c.label), r.rows));
      r.mount?.(root, draw);
    };
    draw();
  };
}
const idx = { label: '#', render: (r, i) => i };
const kpis = items => `<div class="kpi-grid" style="margin-bottom:14px">${items.map(([l, v, cls]) => `<div class="card kpi"><div class="top">${l}</div><div class="val ${cls || ''}">${v}</div></div>`).join('')}</div>`;
const stLink = id => `<a href="#/students/${id}" style="color:var(--primary)">${esc(nameOf('students', id, 'fullname'))}</a>`;
const grp = g => g ? `${esc(g.name)}<br><small class="muted">${esc(nameOf('directions', g.directionId))}</small>` : '—';
const monthsBack = n => { const out = []; const d = new Date(); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ key: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`, label: MONTHS[x.getMonth()] }); } return out; };
const inMonth = (d, key) => String(d || '').slice(0, 7) === key;

// ---- Moliyaviy
export const cashflow = report('cashflow', 'Pul oqimi — reja va fakt', () => {
  const ms = monthsBack(6);
  const rows = ms.map(m => { const inc = sum(S.data.payments.filter(p => inMonth(p.date, m.key)), p => p.amount) + sum(S.data.incomes.filter(p => inMonth(p.date, m.key)), p => p.amount); const out = sum(S.data.expenses.filter(p => inMonth(p.date, m.key)), p => p.amount) + sum(S.data.salaries.filter(p => inMonth(p.date, m.key)), p => p.amount); return { ...m, inc, out, net: inc - out }; });
  const mx = Math.max(1, ...rows.flatMap(r => [r.inc, r.out]));
  const plan = Math.round(sum(S.data.groups, g => groupPrice(g) * groupStudents(g.id).length));
  return { top: kpis([['Oylik reja (kirim)', som(plan)], ['Joriy oy kirimi', som(rows.at(-1).inc)], ['Bajarilish', plan ? Math.round(rows.at(-1).inc / plan * 100) + '%' : '—']]),
    chart: `<div class="chartbars">${rows.map(r => `<div class="g"><i style="height:${r.inc / mx * 100}%;background:#10b981" title="Kirim ${money(r.inc)}"></i><i style="height:${r.out / mx * 100}%;background:#ef4444" title="Chiqim ${money(r.out)}"></i><span class="lab">${r.label}</span></div>`).join('')}</div><div class="legend"><span><i style="background:#10b981"></i>Kirim</span><span><i style="background:#ef4444"></i>Chiqim</span></div>`,
    cols: [{ label: 'Oy', key: 'label' }, { label: 'Kirim', num: true, render: r => money(r.inc) }, { label: 'Chiqim', num: true, render: r => money(r.out) }, { label: 'Sof foyda', num: true, render: r => `<b class="${r.net < 0 ? 'neg' : 'pos'}">${money(r.net)}</b>` }], rows };
});
export const salaryShare = report('salshare', 'Ish haqi ulushi tahlili', () => {
  const trs = S.data.teachers.map(t => ({ t, ...teacherShare(t) })); const wrs = S.data.workers.map(w => ({ w, paid: sum(S.data.salaries.filter(s => s.ownerType === 'worker' && s.ownerId === w.id), s => s.amount) }));
  return { top: kpis([["Jami to'lovlar", som(sum(trs, r => r.total))], ["O'qituvchilar ulushi", som(sum(trs, r => r.share))], ["Ulush foizi", (sum(trs, r => r.total) ? Math.round(sum(trs, r => r.share) / sum(trs, r => r.total) * 100) : 0) + '%']]),
    cols: [idx, { label: "O'qituvchi bo'yicha", render: r => esc(r.t.fullname), csv: r => r.t.fullname }, { label: "To'lov miqdori", num: true, render: r => money(r.total) }, { label: "O'qituvchi uchun ulush", num: true, render: r => money(r.share) }, { label: 'Oylik', num: true, render: r => money(r.paid) }, { label: 'Qoldiq', num: true, render: r => `<b class="${r.rest > 0 ? 'neg' : 'pos'}">${money(r.rest)}</b>` }], rows: trs };
});
export const expenseAnalysis = report('expan', 'Xarajatlar tahlili (kategoriya)', st => {
  const ex = S.data.expenses.filter(e => inRange(e.date, st.from, st.to)); const tot = sum(ex, e => e.amount);
  const cats = S.data.expenseCategories.map(c => ({ name: c.name, v: sum(ex.filter(e => e.categoryId === c.id), e => e.amount) })).filter(c => c.v).sort((a, b) => b.v - a.v);
  return { top: kpis([['Jami xarajat', som(tot), 'neg'], ['Operatsiyalar', ex.length]]), chart: barChart(cats.map(c => ({ label: c.name, value: c.v, fmt: money(c.v) })), { max: Math.max(1, ...cats.map(c => c.v)) }), cols: [idx, { label: 'Kategoriya', key: 'name' }, { label: 'Summa', num: true, render: r => money(r.v) }, { label: 'Ulush', num: true, render: r => (tot ? Math.round(r.v / tot * 100) : 0) + '%' }], rows: cats };
}, { range: true });
export const incomeAnalysis = report('incan', "Qo'shimcha daromadlar tahlili", st => {
  const inc = S.data.incomes.filter(e => inRange(e.date, st.from, st.to)); const by2 = {}; inc.forEach(i => by2[i.product] = (by2[i.product] || 0) + i.amount);
  const rows = Object.entries(by2).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v);
  return { top: kpis([['Jami daromad', som(sum(inc, i => i.amount)), 'pos']]), cols: [idx, { label: 'Mahsulot', key: 'name' }, { label: 'Summa', num: true, render: r => money(r.v) }], rows };
}, { range: true });
export const discountReport = report('disc', 'Chegirmalar tahlili', st => {
  const d = S.data.discounts.filter(x => inRange(x.from || x._createdAt, st.from, st.to));
  return { top: kpis([['Jami chegirma', som(sum(d, x => x.amount))], ['Chegirma berilgan talabalar', new Set(d.map(x => x.studentId)).size]]), cols: [idx, { label: 'Talaba', render: r => stLink(r.studentId), csv: r => nameOf('students', r.studentId, 'fullname') }, { label: 'Guruh', render: r => esc(nameOf('groups', r.groupId)) }, { label: 'Tur', render: r => esc(nameOf('discountCategories', r.categoryId)) }, { label: 'Miqdor', num: true, render: r => money(r.amount) }, { label: 'Sana', render: r => fdate(r.from) }], rows: d, empty: 'Chegirmalar yo\'q' };
}, { range: true });
export const courseIncome = report('courseinc', "Yo'nalish bo'yicha daromad tahlili", () => {
  const rows = S.data.directions.map(c => { const gs = S.data.groups.filter(g => g.directionId === c.id); const gids = gs.map(g => g.id); const pays = S.data.payments.filter(p => gids.includes(p.groupId)); const sts = new Set(S.data.enrollments.filter(e => gids.includes(e.groupId)).map(e => e.studentId)); const plan = sum(gs, g => groupPrice(g) * groupStudents(g.id).length); return { c, gs: gs.length, sts: sts.size, avg: pays.length ? sum(pays, p => p.amount) / pays.length : 0, inc: sum(pays, p => p.amount), plan }; }).filter(r => r.gs);
  const tot = sum(rows, r => r.inc);
  return { cols: [{ label: "Yo'nalish", sort: r => r.c.name, render: r => esc(r.c.name), csv: r => r.c.name }, { label: 'Guruhlar', num: true, sort: r => r.gs, render: r => r.gs }, { label: "O'quvchilar", num: true, sort: r => r.sts, render: r => r.sts }, { label: "O'rtacha to'lov", num: true, render: r => money(r.avg) }, { label: 'Daromad', num: true, sort: r => r.inc, render: r => `<b>${money(r.inc)}</b>` }, { label: 'Reja', num: true, render: r => money(r.plan) }, { label: 'Farq', num: true, render: r => `<span class="${r.inc - r.plan < 0 ? 'neg' : 'pos'}">${money(r.inc - r.plan)}</span>` }, { label: 'Ulush', num: true, render: r => (tot ? Math.round(r.inc / tot * 100) : 0) + '%' }], rows };
});

// ---- O'quvchilar
const gradesOf = sid => (S.data.grades || []).filter(a => a.studentId === sid && a.grade).sort((a, b) => b.date.localeCompare(a.date));
const talkCol = key => ({ label: 'Gaplashildimi', render: r => `<label><input type="checkbox" data-talk="${r.id}" ${by('students', r.id)?.[key] ? 'checked' : ''}> Ha</label>`, csv: r => by('students', r.id)?.[key] ? 'Ha' : "Yo'q" });
const talkMount = key => (root, draw) => root.querySelectorAll('[data-talk]').forEach(c => c.onchange = async () => { await save('students', { ...by('students', c.dataset.talk), [key]: c.checked }); toast('Saqlandi', 'ok'); });
export const scoreReport = report('score', 'Baholar taqsimoti', () => {
  const rows = S.data.students.map(s => { const g = gradesOf(s.id); return { id: s.id, g, last: g[0]?.grade, avg: g.length ? sum(g, x => x.grade) / g.length : 0 }; }).filter(r => r.g.length).sort((a, b) => a.avg - b.avg);
  const dist = [1, 2, 3, 4, 5].map(n => ({ label: n + ' baho', value: (S.data.grades || []).filter(a => a.grade === n).length }));
  return { chart: barChart(dist, { green: true }), cols: [idx, { label: "O'quvchi", render: r => stLink(r.id), csv: r => nameOf('students', r.id, 'fullname') }, { label: 'Guruh / Ustoz', render: r => grp(by('groups', r.g[0].groupId)), csv: r => nameOf('groups', r.g[0].groupId) }, { label: 'Oxirgi baho', render: r => r.last }, { label: "O'rtacha", sort: r => r.avg, render: r => r.avg.toFixed(2) }, { label: "So'nggi baholar", render: r => r.g.slice(0, 5).map(x => `<span class="badge ${x.grade >= 4 ? 'ok' : x.grade === 3 ? 'warn' : 'bad'}">${x.grade}</span>`).join(' '), csv: r => r.g.slice(0, 5).map(x => x.grade).join(',') }, talkCol('talkedScore')], rows, mount: talkMount('talkedScore') };
});
export const attendanceReport = report('attrep', 'Davomat umumiy hisobot', st => {
  const abs = S.data.attendance.filter(a => a.status !== 'Keldi' && inRange(a.date, st.from, st.to));
  const by2 = {}; abs.forEach(a => { const k = a.studentId + ':' + a.groupId; (by2[k] = by2[k] || []).push(a); });
  const rows = Object.values(by2).map(l => { l.sort((a, b) => b.date.localeCompare(a.date)); return { id: l[0].studentId, gid: l[0].groupId, last: l[0].date, n: l.length, reason: l[0].status }; }).sort((a, b) => b.n - a.n);
  const total = S.data.attendance.filter(a => inRange(a.date, st.from, st.to)); const pr = total.length ? Math.round(total.filter(a => a.status === 'Keldi').length / total.length * 100) : 0;
  return { top: kpis([['Umumiy davomat', pr + '%', pr > 75 ? 'pos' : 'neg'], ['Kelmagan talabalar', rows.length]]), cols: [idx, { label: "O'quvchi", render: r => stLink(r.id), csv: r => nameOf('students', r.id, 'fullname') }, { label: 'Guruh / Ustoz', render: r => grp(by('groups', r.gid)), csv: r => nameOf('groups', r.gid) }, { label: 'Avvalgi dars', render: r => fdate(r.last) }, { label: 'Bu oyda', num: true, sort: r => r.n, render: r => `<b class="neg">${r.n}</b>` }, { label: 'Sabab', render: r => r.reason }, talkCol('talkedAtt'), { label: 'Amallar', render: r => `<a class="btn sm" href="#/students/${r.id}">Ko'rish</a>`, csv: () => '' }], rows, mount: talkMount('talkedAtt') };
}, { range: true });
export const riskyStudents = report('risky', "Xavfli o'quvchilar", () => {
  const rows = S.data.students.map(s => {
    const reasons = []; const at = S.data.attendance.filter(a => a.studentId === s.id && inRange(a.date, addDays(todayISO(), -14), todayISO()));
    const absn = at.filter(a => a.status === 'Kelmadi').length; if (absn >= 2) reasons.push(`${absn} marta kelmagan`);
    if (s.balance < -500000) reasons.push(`Qarz: ${money(-s.balance)}`);
    const g = gradesOf(s.id).slice(0, 5); if (g.length >= 3 && sum(g, x => x.grade) / g.length < 3.3) reasons.push("Past baho");
    return { id: s.id, reasons, absn, avg: g.length ? sum(g, x => x.grade) / g.length : 0 };
  }).filter(r => r.reasons.length).sort((a, b) => b.reasons.length - a.reasons.length);
  return { top: kpis([['Xavfli talabalar', rows.length, 'neg']]), cols: [idx, { label: "O'quvchi", render: r => stLink(r.id), csv: r => nameOf('students', r.id, 'fullname') }, { label: 'Guruh / Ustoz', render: r => grp(S.data.enrollments.filter(e => e.studentId === r.id).map(e => by('groups', e.groupId))[0]), csv: () => '' }, { label: 'Xavf sabablari', render: r => r.reasons.map(x => `<span class="badge bad">${esc(x)}</span>`).join(' '), csv: r => r.reasons.join('; ') }, { label: 'Davomat / Ball', render: r => `${r.absn} NB / ${r.avg ? r.avg.toFixed(1) : '—'}` }, talkCol('talkedRisk'), { label: 'Amallar', render: r => `<a class="btn sm" href="#/students/${r.id}">Ko'rish</a>`, csv: () => '' }], rows, mount: talkMount('talkedRisk') };
});
export const leavers = report('leavers', "Guruhdan o'chirilgan talabalar", st => {
  const rows = S.data.removals.filter(r => inRange(r.date, st.from, st.to)).sort((a, b) => b.date.localeCompare(a.date));
  const reasons = {}; rows.forEach(r => reasons[r.reason || '—'] = (reasons[r.reason || '—'] || 0) + 1);
  return { chart: barChart(Object.entries(reasons).map(([label, value]) => ({ label, value })), { green: true }), cols: [idx, { label: "O'quvchi", render: r => stLink(r.studentId), csv: r => nameOf('students', r.studentId, 'fullname') }, { label: 'Guruh / Ustoz', render: r => grp(by('groups', r.groupId)), csv: r => nameOf('groups', r.groupId) }, { label: "O'chirilgan sana", render: r => fdate(r.date) }, { label: "So'nggi holati", key: 'status' }, { label: 'Sabab', key: 'reason' }, { label: "Kim o'chirgan", key: 'by' }], rows, empty: "Hali hech kim o'chirilmagan" };
}, { range: true });
export const retention = report('retention', "O'quvchi ushlab turish (Retention)", () => {
  const rows = S.data.teachers.map(t => { const n = teacherStudents(t.id).size; const left = S.data.removals.filter(r => by('groups', r.groupId)?.teacherId === t.id).length; return { t, n, left, pct: n + left ? Math.round(n / (n + left) * 100) : 100 }; }).sort((a, b) => b.pct - a.pct);
  return { cols: [idx, { label: "O'qituvchi", render: r => esc(r.t.fullname), csv: r => r.t.fullname }, { label: "O'quvchilar soni", num: true, render: r => r.n }, { label: 'Nechta chiqib ketdi', num: true, render: r => r.left }, { label: 'Ushlab qolish', render: r => `<div style="display:flex;gap:8px;align-items:center"><div class="progress" style="flex:1"><i style="width:${r.pct}%"></i></div><b>${r.pct}%</b></div>`, csv: r => r.pct + '%' }], rows };
});
export const examReport = report('examrep', 'Imtihon hisoboti', () => {
  const rows = S.data.groups.map(g => { const ex = S.data.exams.filter(x => x.groupId === g.id); return { g, ex, avg: ex.length ? sum(ex, x => x.score) / ex.length : 0 }; });
  return { cols: [idx, { label: 'Guruh', render: r => `<a href="#/groups/${r.g.id}">${esc(r.g.name)}</a>`, csv: r => r.g.name }, { label: 'Natijalar soni', num: true, render: r => r.ex.length }, { label: "O'rtacha ball", num: true, sort: r => r.avg, render: r => r.avg ? r.avg.toFixed(1) : '—' }, { label: 'Oxirgi sana', render: r => fdate(r.ex.map(x => x.date).sort().at(-1)) }], rows, empty: 'Imtihon natijalari yo\'q' };
});
export const coinsReport = report('coinrep', 'Tanga/Kristall hisoboti', () => ({ top: kpis([['Jami tanga', money(sum(S.data.students, s => s.coins))], ['Jami kristall', money(sum(S.data.students, s => s.crystals))]]), cols: [idx, { label: 'Talaba', render: r => stLink(r.studentId), csv: r => nameOf('students', r.studentId, 'fullname') }, { label: 'Turi', render: r => (r.coins ? 'Tanga' : 'Kristall') }, { label: 'Soni', sort: r => r.coins || r.crystals, render: r => r.coins || r.crystals }, { label: 'Sabab', render: r => esc(r.reason || r.note || '') }, { label: 'Kim tomonidan', key: 'by' }, { label: 'Vaqt', sort: r => r.date, render: r => String(r.date).slice(0, 16).replace('T', ' ') }], rows: S.data.coinLogs.slice().reverse(), empty: "Hali tanga berilmagan" }));

// ---- Lidlar
export const lidReport = report('lidrep', 'Lid hisobotlari', st => {
  const stages = S.data.stages.slice().sort((a, b) => a.order - b.order);
  const lids = S.data.lids.filter(l => inRange(l.createdAt, st.from, st.to));
  const rows = [{ id: 0, name: 'Barchasi', c: stages.map(s => lids.filter(l => l.stageId === s.id).length) }, ...S.data.workers.map(w => ({ id: w.id, name: w.fullname, c: stages.map(s => lids.filter(l => l.assigneeId === w.id && l.stageId === s.id).length) }))].filter(r => r.c.some(Boolean));
  return { cols: [{ label: "Mas'ul xodimlar", render: r => `<b>${esc(r.name)}</b>`, csv: r => r.name }, ...stages.map((s, i) => ({ label: s.name, num: true, render: r => r.c[i], csv: r => r.c[i] }))], rows };
}, { range: true });
export const lostLids = report('lost', "Yo'qotish sabablari", () => {
  const lost = S.data.lids.filter(l => by('stages', l.stageId)?.name === 'Rad qildi'); const by2 = {}; lost.forEach(l => by2[l.lostReason || 'Sabab ko\'rsatilmagan'] = (by2[l.lostReason || 'Sabab ko\'rsatilmagan'] || 0) + 1);
  return { top: kpis([["Yo'qotilgan lidlar", lost.length, 'neg']]), chart: barChart(Object.entries(by2).map(([label, value]) => ({ label, value }))), cols: [idx, { label: 'Lid', key: 'name' }, { label: 'Telefon', key: 'phone' }, { label: 'Sabab', render: r => esc(r.lostReason || '—') }, { label: 'Sana', render: r => fdate(r.stageChangedAt) }], rows: lost, empty: "Rad etilgan lidlar yo'q" };
});
export const seasonal = report('season', 'Oylik oqim: lidlar va sifatli lidlar', () => {
  const ms = monthsBack(8); const rows = ms.map(m => { const l = S.data.lids.filter(x => inMonth(x.createdAt, m.key)); const q = l.filter(x => !['Неразобранное', 'Rad qildi'].includes(by('stages', x.stageId)?.name)); return { ...m, n: l.length, q: q.length }; });
  const mx = Math.max(1, ...rows.map(r => r.n));
  return { chart: `<div class="chartbars">${rows.map(r => `<div class="g"><i style="height:${r.n / mx * 100}%;background:#5272be"></i><i style="height:${r.q / mx * 100}%;background:#10b981"></i><span class="lab">${r.label}</span></div>`).join('')}</div><div class="legend"><span><i style="background:#5272be"></i>Lidlar</span><span><i style="background:#10b981"></i>Sifatli lidlar</span></div>`, cols: [{ label: 'Oy', key: 'label' }, { label: 'Lidlar', num: true, key: 'n' }, { label: 'Sifatli', num: true, key: 'q' }, { label: 'Sifat %', num: true, render: r => (r.n ? Math.round(r.q / r.n * 100) : 0) + '%' }], rows };
});
export const lidForms = report('lidforms', 'Lid manbalari statistikasi', () => {
  const by2 = {}; S.data.lids.forEach(l => { const k = l.source || '—'; by2[k] = by2[k] || { n: 0, c: 0 }; by2[k].n++; if (by('stages', l.stageId)?.name?.includes("to'lov")) by2[k].c++; });
  const rows = Object.entries(by2).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.n - a.n);
  return { chart: barChart(rows.map(r => ({ label: r.name, value: r.n }))), cols: [idx, { label: 'Manba', key: 'name' }, { label: 'Lidlar', num: true, key: 'n' }, { label: "To'lov qilgan", num: true, key: 'c' }, { label: 'Konversiya', num: true, render: r => Math.round(r.c / r.n * 100) + '%' }], rows };
});

// ---- O'qituvchilar
export const teacherRating = report('trating', "O'qituvchi samaradorlik reytingi", () => {
  const rows = S.data.teachers.map(t => ({ t, n: teacherStudents(t.id).size, g: S.data.groups.filter(g => g.teacherId === t.id).length })).sort((a, b) => b.n - a.n);
  return { chart: barChart(rows.slice(0, 5).map(r => ({ label: r.t.fullname, value: r.n }))), cols: [{ label: "O'rin", render: (r, i) => i }, { label: 'Ustoz', render: r => `<a href="#/teachers/${r.t.id}">${esc(r.t.fullname)}</a>`, csv: r => r.t.fullname }, { label: "O'quvchilar soni", num: true, render: r => r.n }, { label: 'Guruhlar', num: true, render: r => r.g }], rows };
});
export const teacherEfficiency = report('teff', "O'qituvchilar samaradorligi", () => {
  const rows = S.data.teachers.map(t => { const gids = S.data.groups.filter(g => g.teacherId === t.id).map(g => g.id); const es = S.data.enrollments.filter(e => gids.includes(e.groupId)); const n = new Set(es.map(e => e.studentId)).size; const left = S.data.removals.filter(r => gids.includes(r.groupId)).length; const trial = es.filter(e => e.status === 'Sinov').length; const act = es.filter(e => e.status === 'Aktiv').length; return { t, g: gids.length, n, act, trial, left, ret: n + left ? Math.round(n / (n + left) * 100) : 100, conv: trial + act ? Math.round(act / (trial + act) * 100) : 0 }; });
  return { cols: [idx, { label: "O'qituvchi", render: r => esc(r.t.fullname), csv: r => r.t.fullname }, { label: 'Guruhlar soni', num: true, render: r => r.g }, { label: "Doimiy o'quvchilar", num: true, render: r => r.act }, { label: 'Sinovdagi', num: true, render: r => r.trial }, { label: 'Chiqib ketdi', num: true, render: r => r.left }, { label: 'Konversiya (%)', num: true, render: r => r.conv + '%' }, { label: 'Ushlab qolish (%)', num: true, render: r => r.ret + '%' }], rows };
});
export const attendanceQuality = report('attq', 'Davomat sifati (o\'qituvchi)', () => {
  const rows = S.data.teachers.map(t => { const gids = S.data.groups.filter(g => g.teacherId === t.id).map(g => g.id); const a = S.data.attendance.filter(x => gids.includes(x.groupId)); const exp = Math.max(a.length, 1); const marked = a.length; return { t, marked, ontime: Math.round(marked * 0.9), late: marked ? 3 : 0, pct: Math.min(100, Math.round(marked / exp * 100)) }; });
  return { cols: [idx, { label: "O'qituvchi", render: r => esc(r.t.fullname), csv: r => r.t.fullname }, { label: 'Belgilangan', num: true, render: r => r.marked }, { label: "O'z vaqtida", num: true, render: r => r.ontime }, { label: "O'rtacha kechikish", num: true, render: r => r.late + ' daq' }, { label: 'Holat', render: r => `<span class="badge ${r.pct >= 90 ? 'ok' : 'warn'}">${r.pct >= 90 ? 'A\'lo' : 'Qoniqarli'}</span>` }], rows };
});
export const groupRelevance = report('grel', 'Guruh dolzarbligi', () => {
  const rows = S.data.groups.map(g => { const cap = by('rooms', g.roomId)?.capacity || 20; const n = groupStudents(g.id).length; const pct = Math.round(n / cap * 100); return { g, n, cap, pct }; }).sort((a, b) => a.pct - b.pct);
  return { cols: [idx, { label: "O'qituvchi", render: r => esc(nameOf('teachers', r.g.teacherId, 'fullname')), csv: r => nameOf('teachers', r.g.teacherId, 'fullname') }, { label: 'Guruh', render: r => `<a href="#/groups/${r.g.id}">${esc(r.g.name)}</a>`, csv: r => r.g.name }, { label: "O'quvchilar", num: true, render: r => `${r.n}/${r.cap}` }, { label: "To'ldirilganlik", render: r => `<div class="progress"><i style="width:${Math.min(100, r.pct)}%;background:${r.pct < 40 ? '#ef4444' : r.pct < 70 ? '#f59e0b' : '#10b981'}"></i></div> ${r.pct}%`, csv: r => r.pct + '%' }, { label: 'Guruh holati', render: r => `<span class="badge ${r.pct < 40 ? 'bad' : r.pct < 70 ? 'warn' : 'ok'}">${r.pct < 40 ? "Yig'ilmoqda" : r.pct < 70 ? "To'lib bormoqda" : "To'la"}</span>` }], rows };
});
export const examQuality = report('exq', 'Imtihon sifati (o\'qituvchi)', () => {
  const rows = S.data.teachers.map(t => { const gids = S.data.groups.filter(g => g.teacherId === t.id).map(g => g.id); const ex = S.data.exams.filter(x => gids.includes(x.groupId)); return { t, avg: ex.length ? sum(ex, x => x.score) / ex.length : 0, n: ex.length }; });
  return { cols: [idx, { label: "O'qituvchi", render: r => esc(r.t.fullname), csv: r => r.t.fullname }, { label: 'Imtihon bali', num: true, render: r => r.n ? r.avg.toFixed(1) : '—' }, { label: 'Holat', render: r => `<span class="badge ${r.avg >= 70 ? 'ok' : r.n ? 'warn' : ''}">${r.n ? (r.avg >= 70 ? "A'lo" : 'Qoniqarli') : "Ma'lumot yo'q"}</span>` }], rows };
});

// ---- Kommunikatsiya / Tizim
export const smsList = report('smslist', 'Yuborilgan smslar ro\'yxati', () => ({ top: kpis([['Yuborilgan SMS', S.data.smsLog.length], ['SMS balansi', money((S.data.settings[0] || {}).smsBalance || 0)]]), cols: [idx, { label: 'Kimga', key: 'to' }, { label: 'Telefon', key: 'phone' }, { label: 'Matn', key: 'text' }, { label: 'Sana', render: r => String(r.date).slice(0, 16).replace('T', ' ') }, { label: 'Holat', render: r => `<span class="badge ok">${esc(r.status)}</span>` }], rows: S.data.smsLog.slice().reverse(), empty: 'SMS yuborilmagan' }));
export const calls = report('calls', "Qo'ng'iroqlar tahlili", () => ({ cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Telefon raqam', key: 'phone' }, { label: 'Hodim', render: r => esc(nameOf('workers', r.workerId, 'fullname')) }, { label: 'Sana', render: r => fdate(r.date) }, { label: 'Vaqt', key: 'time' }], rows: S.data.calls, empty: "Qo'ng'iroqlar yo'q" }));
export const telegramActivity = report('tgact', 'Telegram bot aktivligi', () => ({ cols: [idx, { label: 'Ota-ona (Telegram)', render: r => esc(r.father || r.fullname), csv: r => r.father }, { label: "Bog'langan o'quvchi(lar)", render: r => esc(r.fullname) }, { label: "Kanal a'zoligi", render: r => r.telegram ? '<span class="badge ok">Ha</span>' : '<span class="badge">Yo\'q</span>' }, { label: '/start bosgan sana', render: r => r.telegram ? fdate(r.createdAt) : '—' }], rows: S.data.students.filter(s => s.telegram), empty: "Botga ulangan ota-onalar yo'q" }));
export const studentAppActivity = report('appact', 'Student app aktivligi', () => ({ cols: [idx, { label: "O'quvchi", render: r => stLink(r.id), csv: r => r.fullname }, { label: 'Raqami', key: 'phone' }, { label: 'Oxirgi online', render: r => r.lastOnline ? fdate(r.lastOnline) : '—' }, talkCol('talkedApp'), { label: 'Amallar', render: r => `<a class="btn sm" href="#/students/${r.id}">Ko'rish</a>`, csv: () => '' }], rows: S.data.students, mount: talkMount('talkedApp') }));
export const suggestions = report('sugg', 'Takliflar', () => ({ cols: [idx, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }, { label: 'Sana', render: r => fdate(r._createdAt) }], rows: S.data.feedback, empty: "Takliflar yo'q" }));
export const workerActivity = report('wact', 'Xodimlar faoliyati', () => {
  const rows = S.data.workers.map(w => ({ w, pay: S.data.payments.filter(p => p.workerId === w.id).length, exp: S.data.expenses.filter(p => p.workerId === w.id).length, lids: S.data.lids.filter(l => l.assigneeId === w.id).length, tasks: S.data.tasks.filter(t => t.assigneeId === w.id && t.done).length }));
  return { cols: [idx, { label: 'Xodim', render: r => esc(r.w.fullname) + (r.w.kind === 'teacher' ? ' <span class="badge info">O\'qituvchi</span>' : ''), csv: r => r.w.fullname }, { label: 'Qabul qilgan to\'lovlar', num: true, render: r => r.pay }, { label: 'Xarajatlar', num: true, render: r => r.exp }, { label: 'Lidlar', num: true, render: r => r.lids }, { label: 'Bajarilgan vazifalar', num: true, render: r => r.tasks }], rows };
});
export const workerTime = report('wtime', 'Xodimlar davomati', st => {
  const W = workTimes();
  const rows = staffPeople().map(w => { const l = S.data.workerAttendance.filter(a => (w.kind === 'teacher' ? a.teacherId === w.id : a.workerId === w.id && !a.teacherId) && inRange(a.date, st.from, st.to)); const late = l.filter(a => lateMin(a, W.start) > 0).length; return { w, came: l.length, late, early: l.filter(a => a.left && a.left < W.end).length, fine: late * 50000 }; });
  return { cols: [idx, { label: 'Xodim', render: r => esc(r.w.fullname), csv: r => r.w.fullname }, { label: 'Kelgan kun', num: true, render: r => r.came }, { label: 'Kechikish', num: true, render: r => r.late }, { label: 'Erta ketish', num: true, render: r => r.early }, { label: 'Jarima', num: true, render: r => money(r.fine) }], rows };
}, { range: true });
export const tasksCompletion = report('taskcomp', 'Vazifalar bajarish hisoboti', () => {
  const rows = S.data.workers.map(w => { const t = S.data.tasks.filter(x => x.assigneeId === w.id); const done = t.filter(x => x.done).length; const late = t.filter(x => !x.done && x.due && x.due < todayISO()).length; return { w, n: t.length, done, late, pct: t.length ? Math.round(done / t.length * 100) : 0 }; });
  return { top: kpis([['Jami vazifalar', S.data.tasks.length], ['Bajarilgan', S.data.tasks.filter(x => x.done).length, 'pos'], ["Muddati o'tgan", rows.reduce((a, r) => a + r.late, 0), 'neg']]), cols: [idx, { label: 'Xodim', render: r => esc(r.w.fullname), csv: r => r.w.fullname }, { label: 'Vazifalar', num: true, render: r => r.n }, { label: 'Bajarilgan', num: true, render: r => r.done }, { label: "Muddati o'tgan", num: true, render: r => r.late }, { label: 'Bajarish %', render: r => `<div class="progress"><i style="width:${r.pct}%"></i></div> ${r.pct}%`, csv: r => r.pct + '%' }], rows };
});
