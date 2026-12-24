import { S, esc, money, som, ico, sum, by, nameOf, todayISO, addDays, inRange, spark, barChart, studentStatus, DAYS_JS } from './core.js';
import { teacherStudents } from '@/features/hr/teachers';

export function balanceOf(s) { return Number(s.balance) || 0; }

export function dashboard(root) {
  const st = (window.__dash = window.__dash || { kind: 'month', from: '', to: '' });
  const range = () => {
    const t = todayISO();
    if (st.kind === 'today') return [t, t];
    if (st.kind === 'week') return [addDays(t, -6), t];
    if (st.kind === 'custom' && st.from && st.to) return [st.from, st.to];
    return [t.slice(0, 8) + '01', t];
  };
  const draw = () => {
    const [from, to] = range(); const D = S.data;
    const pays = D.payments.filter(p => inRange(p.date, from, to));
    const inc = D.incomes.filter(p => inRange(p.date, from, to));
    const exp = D.expenses.filter(p => inRange(p.date, from, to));
    const sal = D.salaries.filter(p => inRange(p.date, from, to));
    const stat = {}; D.students.forEach(s => { const x = studentStatus(s.id); stat[x] = (stat[x] || 0) + 1; });
    const newS = D.students.filter(s => inRange(s.createdAt, from, to));
    const lids = D.lids.filter(l => inRange(l.createdAt, from, to));
    const certificates = (D.certificates || []).filter(c => inRange(c.date || c.issuedAt, from, to) || inRange(c.createdAt, from, to));
    const certStudents = new Set(certificates.map(c => Number(c.studentId))).size;
    const latestCerts = (D.certificates || []).filter(c => by('students', c.studentId)).sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')) || b.id - a.id).slice(0, 8);
    const stageIdx = id => (by('stages', id) || {}).order ?? 0;
    const paidLidStage = D.stages.find(s => s.name === "To'liq to'lov" || s.name === "Qisman to'lov qildi");
    const converted = D.lids.filter(l => by('stages', l.stageId)?.name?.includes("to'lov"));
    const conv = D.lids.length ? Math.round(converted.length / D.lids.length * 100) : 0;
    // eng katta yo'qotish bosqichi
    const counts = D.stages.map(s => ({ s, n: D.lids.filter(l => l.stageId === s.id).length }));
    const worst = counts.filter(c => !['Неразобранное', "To'liq to'lov", "Rad qildi"].includes(c.s.name)).sort((a, b) => b.n - a.n)[0];
    const debtors = D.students.filter(s => balanceOf(s) < 0);
    const debtSum = sum(debtors, balanceOf);
    const kirim = sum(pays, p => p.amount) + sum(inc, p => p.amount);
    const chiqim = sum(exp, p => p.amount) + sum(sal, p => p.amount);
    const dayVals = (arr, f = () => 1) => { const days = {}; arr.forEach(x => { const d = String(x.date || x.createdAt).slice(0, 10); days[d] = (days[d] || 0) + f(x); }); return Object.keys(days).sort().map(k => days[k]); };
    const k = (label, val, icon, extra = '', sm = false, color, href = '') => `<div class="card kpi${href ? ' kpi-link' : ''}"${href ? ` data-href="${esc(href)}" role="link" tabindex="0"` : ''}><div class="top"><span class="ico" style="--c:${color || 'var(--primary)'}">${ico(icon)}</span>${label}</div><div class="val ${sm ? 'sm' : ''}">${val}</div>${extra}</div>`;
    const sp = (v, c) => spark(v, c);
    // kurslar bo'yicha guruhlar/o'quvchilar
    const courseG = D.directions.map(c => ({ label: c.name, value: D.groups.filter(g => g.directionId === c.id).length })).filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 5);
    const courseS = D.directions.map(c => ({ label: c.name, value: new Set(D.enrollments.filter(e => by('groups', e.groupId)?.directionId === c.id).map(e => e.studentId)).size })).filter(x => x.value).sort((a, b) => b.value - a.value).slice(0, 5);
    const teachTop = D.teachers.map(t => ({ t, n: teacherStudents(t.id).size })).sort((a, b) => b.n - a.n).slice(0, 3);
    root.innerHTML = `
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap"><div class="seg">
        ${[['today', 'Bugun'], ['week', 'Haftalik'], ['month', 'Oy']].map(([k2, l]) => `<button class="${st.kind === k2 ? 'active' : ''}" data-k="${k2}">${l}</button>`).join('')}
        <button class="${st.kind === 'custom' ? 'active' : ''}" data-k="custom">${ico('cal').replace('<svg', '<svg width="14" height="14"')} Dan - gacha</button></div>
        ${st.kind === 'custom' ? `<input type="date" id="df" value="${st.from}"> <input type="date" id="dt" value="${st.to}">` : ''}
        <span class="muted" style="margin-left:auto">${from} — ${to}</span></div>
      <div class="kpi-grid">
        ${k("Faol o'quvchilar", stat["O'qimoqda"] || 0, 'grad', sp(dayVals(newS), '#ef4444'), false, '#3b82f6', '/students')}
        ${k("Sinovdagi o'quvchilar", stat['Sinov darsida'] || 0, 'userPlus', sp(dayVals(newS), '#10b981'), false, '#6366f1', '/students')}
        ${k("Akademik ta'tildagilar", stat["Akademik ta'til"] || 0, 'calClock', sp([0, 0, 1, 0]), false, '#0ea5e9', '/students')}
        ${k("Faollashtirilgan o'quvchilar", D.enrollments.filter(e => e.status === 'Aktiv' && inRange(e.joinedAt, from, to)).length, 'clipboard', sp(dayVals(D.enrollments.filter(e => e.status === 'Aktiv'), () => 1)), false, '#14b8a6', '/students')}
        ${k("Birinchi to'lovni qilganlar", new Set(pays.map(p => p.studentId)).size, 'card', sp(dayVals(pays)), false, '#7c3aed', '/finance/payments')}
        ${k('Umumiy sotuv konversiyasi', conv + '%', 'percent', '', false, '#c026d3', '/lids')}
        ${k("Eng katta yo'qotish bosqichi", worst && worst.n ? esc(worst.s.name) : '—', 'filter', '', true, '#ea580c', '/reports/lost-lids')}
        ${k("Ro'yxatdan o'tgan lidlar", lids.length, 'users', sp(dayVals(lids)), false, '#db2777', '/lids')}
        ${k("Birinchi to'lov qilgan lidlar", converted.length, 'shield', sp([0, 1, 0]), false, '#a16207', '/lids')}
        ${k('Sertifikat olganlar', certStudents, 'award', sp(dayVals(certificates), '#0f766e'), false, '#0f766e', '/certificates/olganlar')}
        ${k('Guruhlar soni', D.groups.length, 'layers', '', false, '#2563eb', '/groups')}
        ${k("To'lovlar", som(sum(pays, p => p.amount)), 'wallet', sp(dayVals(pays, p => p.amount)), true, '#16a34a', '/finance/payments')}
        ${k('Daromadlar', som(sum(inc, p => p.amount)), 'coins', sp(dayVals(inc, p => p.amount)), true, '#059669', '/reports/income-analysis')}
        ${k('Kirim', som(kirim), 'trending', '', true, '#65a30d', '/reports/cashflow')}
        ${k('Xarajatlar', som(sum(exp, p => p.amount)), 'receipt', '', true, '#dc2626', '/finance/expenses')}
        ${k('Ish haqi', som(sum(sal, p => p.amount)), 'briefcase', '', true, '#d97706', '/finance/salaries')}
        ${k('Chiqim', som(chiqim), 'share', '', true, '#e11d48', '/reports/cashflow')}
        <div class="card kpi kpi-link" data-href="/finance/debtors" role="link" tabindex="0"><div class="top"><span class="ico" style="--c:#b91c1c">${ico('landmark')}</span>Qarzdorlik summasi</div><div class="val neg sm" style="font-size:20px">${money(debtSum)}</div></div>
        <div class="card kpi kpi-link" data-href="/finance/debtors" role="link" tabindex="0"><div class="top"><span class="ico" style="--c:#e11d48">${ico('userX')}</span>Qarzdorlar soni</div><div class="val neg">${debtors.length}</div></div>
      </div>
      <div class="panels">
        <div class="card"><div style="display:flex;justify-content:space-between"><h4 class="dash-h"><span class="ico" style="--c:#7c3aed">${ico('layers')}</span>Yo'nalishlar bo'yicha guruhlar soni</h4><a class="btn sm" href="#/groups">Batafsil</a></div>${barChart(courseG, { green: true })}</div>
        <div class="card"><div style="display:flex;justify-content:space-between"><h4 class="dash-h"><span class="ico" style="--c:#0d9488">${ico('grad')}</span>Yo'nalishlar bo'yicha o'quvchilar soni</h4><a class="btn sm" href="#/students">Batafsil</a></div>${barChart(courseS)}</div>
        <div class="card"><div style="display:flex;justify-content:space-between"><h4 class="dash-h"><span class="ico" style="--c:#d97706">${ico('award')}</span>O'quvchi soni bo'yicha ustozlar (Top 3)</h4><a class="btn sm" href="#/reports/teacher-rating">Batafsil</a></div>
          <table class="tbl"><thead><tr><th>#</th><th>Ustoz</th><th>Natija</th></tr></thead><tbody>${teachTop.map((x, i) => `<tr><td>${i + 1}</td><td><a href="#/teachers/${x.t.id}">${esc(x.t.fullname)}</a></td><td><span class="dotc" style="background:var(--primary)"></span>${x.n} <small class="muted">nafar</small></td></tr>`).join('')}</tbody></table></div>
        <div class="card"><div style="display:flex;justify-content:space-between"><h4 class="dash-h"><span class="ico" style="--c:#0f766e">${ico('award')}</span>Sertifikat olganlar <small class="muted">(jami ${new Set((D.certificates || []).map(c => Number(c.studentId))).size} nafar)</small></h4><a class="btn sm" href="#/certificates/olganlar">Batafsil</a></div>
          ${latestCerts.length ? `<table class="tbl"><thead><tr><th>O'quvchi</th><th>Sertifikat</th><th>Sana</th></tr></thead><tbody>${latestCerts.map(c => `<tr><td><a href="#/students/${c.studentId}">${esc(nameOf('students', c.studentId, 'fullname'))}</a></td><td>${esc(c.number || '')}${c.level ? ` <span class="badge ok">${esc(c.level)}</span>` : ''}</td><td>${esc(String(c.date || c.issuedAt || c.createdAt || '').slice(0, 10))}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Hali sertifikat berilmagan</div>'}</div>
        <div class="card"><h4 class="dash-h"><span class="ico" style="--c:#4f46e5">${ico('building')}</span>Filiallar bo'yicha faol o'quvchilar</h4><div style="margin-top:10px">${barChart([{ label: (D.settings[0] || {}).center || 'Topex Texnikum', value: stat["O'qimoqda"] || 0 }], { green: true })}</div></div>
      </div>`;
    root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { st.kind = b.dataset.k; draw(); });
    root.querySelectorAll('[data-href]').forEach(card => {
      const go = () => { location.hash = '#'+card.dataset.href; };
      card.onclick = go;
      card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    });
    root.querySelector('#df')?.addEventListener('change', e => { st.from = e.target.value; draw(); });
    root.querySelector('#dt')?.addEventListener('change', e => { st.to = e.target.value; draw(); });
  };
  draw();
}
