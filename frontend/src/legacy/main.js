import { S, api, load, loadIfStale, ico, esc, toast, by, modal, save, branchList, setHeaderAvatar } from './core.js';
import { routes, NAV } from './routes.js';

const root = document.getElementById('root');

function match(path) {
  for (const [pat, fn] of Object.entries(routes)) {
    const names = []; const re = new RegExp('^' + pat.replace(/:([a-z]+)/g, (_, n) => (names.push(n), '([^/]+)')) + '$');
    const m = path.match(re); if (m) return { fn, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

function loginView() {
  // Telefon + parol (Vercel/production'da parol majburiy; lokal serverda bo'sh qoldirilsa ham kiradi)
  root.innerHTML = `<div class="lg-wrap"><i class="lg-blob b1"></i><i class="lg-blob b2"></i><i class="lg-blob b3"></i>
    <div class="lg-card">
      <div class="lg-logo"><img src="/img/tt-logo.jpg" alt="Tashkent Topexpert Technikum" draggable="false"></div>
      <div class="lg-title">Tashkent Topexpert Technikum</div>
      <label class="lg-field">${ico('phone')}<input id="lp" name="phone" type="tel" autocomplete="username" placeholder="Telefon raqam"></label>
      <label class="lg-field">${ico('lock')}<input id="lw" name="password" type="password" autocomplete="current-password" placeholder="Parol"><button type="button" id="lws" class="lg-eye" title="Parolni ko'rsatish">${ico('eye')}</button></label>
      <div id="lwarn" class="lg-warn" style="display:none"></div>
      <div class="lg-row"><label class="lg-check"><input type="checkbox" id="lrem" checked><span>Eslab qolish</span></label><a href="#" id="lforgot">Parolni unutdingizmi?</a></div>
      <button class="lg-btn" id="lb">KIRISH</button>
    </div></div>`;
  const go = async () => {
    const btn = root.querySelector('#lb'); btn.disabled = true; btn.textContent = 'KIRILMOQDA...';
    try { S.user = await api('/api/login', 'POST', { phone: root.querySelector('#lp').value, password: root.querySelector('#lw').value, remember: root.querySelector('#lrem').checked }); await load(); location.hash = '#/'; boot(); }
    catch (e) { toast(e.message, 'err'); btn.disabled = false; btn.textContent = 'KIRISH'; }
  };
  root.querySelector('#lws').onclick = e => { e.preventDefault(); const i = root.querySelector('#lw'); const h = i.type === 'password'; i.type = h ? 'text' : 'password'; e.currentTarget.classList.toggle('on', h); e.currentTarget.title = h ? 'Parolni yashirish' : "Parolni ko'rsatish"; i.focus(); };
  root.querySelector('#lforgot').onclick = e => { e.preventDefault(); modal({ title: 'Parolni tiklash', size: 'sm', okText: 'Tushunarli', cancelText: 'Yopish', body: "<p style=\"margin-top:0\">Xavfsizlik uchun parolni faqat <b>CEO</b> tiklaydi.</p><p>CEO'ga murojaat qiling: u <b>Sozlamalar → Xodimlar</b> (yoki <b>O'qituvchilar</b>) bo'limida sizga yangi parol qo'yib beradi.</p>", onOk: () => true }); };
  root.querySelector('#lb').onclick = go; root.querySelector('#lw').onkeydown = e => { if (e.key === 'Enter') go(); };
  root.querySelector('#lp').onkeydown = e => { if (e.key === 'Enter') root.querySelector('#lw').focus(); };
  root.querySelector('#lp').focus();
  // Parol yashirin yoziladi — klaviatura kirill (rus) tilida yoki Caps Lock yoqilgan bo'lsa ogohlantiramiz
  const pw = root.querySelector('#lw'), warn = root.querySelector('#lwarn');
  const check = e => {
    const msgs = [];
    if (/[А-Яа-яЁёЎўҚқҒғҲҳ]/.test(pw.value)) msgs.push("Parolda kirill harflari bor — klaviaturani ingliz (EN) tiliga o'tkazing (Alt+Shift yoki Win+Space)");
    if (e?.getModifierState?.('CapsLock')) msgs.push('Caps Lock yoqilgan — katta harflar yozilyapti');
    warn.innerHTML = msgs.map(m => '⚠ ' + m).join('<br>'); warn.style.display = msgs.length ? 'block' : 'none';
  };
  pw.addEventListener('input', check); pw.addEventListener('keyup', check); pw.addEventListener('keydown', check);
}

// ---- Sidebar: ingichka ikonali panel; bo'lim ustiga borilganda (yoki bosilganda) yonida menyu ochiladi.
// Bir vaqtda faqat bitta bo'lim menyusi ochiq turadi.
const chevR = '<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
let closeTimer = null;
function placeFly(sec) {
  const fly = sec.querySelector('.side-sub'), head = sec.querySelector('.side-head'); if (!fly || !head) return;
  const r = head.getBoundingClientRect();
  fly.style.left = (sec.closest('.sidebar').offsetWidth + 12) + 'px'; // panel doim chap chetda turadi (telefonda chiqib kelayotgan paytda ham) fly.style.top = '0px';
  const h = fly.offsetHeight, vh = window.innerHeight;
  fly.style.top = Math.max(12, Math.min(r.top, vh - h - 12)) + 'px';
}
function openSec(sec) {
  clearTimeout(closeTimer);
  sec.parentElement.querySelectorAll(':scope > .side-sec.open').forEach(o => o !== sec && o.classList.remove('open'));
  sec.classList.add('open'); placeFly(sec);
}
const closeSec = sec => sec.classList.remove('open');
const closeAllSecs = () => root.querySelectorAll('.side-sec.open').forEach(closeSec);
// Har sahifaga mos ikonka (ma'lumot emas, faqat ko'rinish); topilmasa bo'lim ikonkasi qo'yiladi
const ITEM_ICONS = [[/^\/archive\//, 'archive'], [/\/finance\/dashboard$/, 'wallet'], [/\/finance\/sheet$/, 'list'], [/contracts-dash/, 'fileSign'], [/\/finance\/payments/, 'card'], [/\/finance\/expenses|expense-analysis/, 'receipt'], [/debtors/, 'landmark'], [/\/finance\/salaries/, 'handCoins'], [/salary-share/, 'pie'], [/\/finance\/kpi/, 'target'], [/\/finance\/bonus/, 'gift'], [/online/, 'smartphone'], [/cashflow/, 'line'], [/income-analysis|course-income/, 'chart'], [/\/reports\/discounts|discount-categories/, 'percent'], [/scores|exam-quality/, 'award'], [/\/reports\/attendance$|attendance-quality/, 'calCheck'], [/risky/, 'alert'], [/leavers/, 'userX'], [/retention/, 'refreshCcw'], [/\/reports\/exams|exam-templates/, 'clipboard'], [/\/reports\/coins|\/settings\/coins/, 'coins'], [/\/reports\/lids$/, 'chart'], [/lost-lids/, 'userX'], [/seasonal/, 'line'], [/lid-forms|forms-lid/, 'formInput'], [/teacher-rating/, 'star'], [/teacher-efficiency/, 'activity'], [/group-relevance/, 'usersRound'], [/\/reports\/sms|buy-sms/, 'send'], [/sms-templates/, 'fileText'], [/auto-sms/, 'sparkles'], [/calls/, 'phoneCall'], [/telegram|\/settings\/bot/, 'bot'], [/student-app/, 'smartphone'], [/suggestions|feedback/, 'messages'], [/worker-activity/, 'activity'], [/worker-time|worker-attendance/, 'calClock'], [/tasks-completion/, 'listChecks'], [/\/lids$/, 'userPlus'], [/referral/, 'share'], [/news/, 'newspaper'], [/events/, 'party'], [/directions/, 'layers'], [/\/groups$/, 'usersRound'], [/schedule/, 'calDays'], [/courses/, 'book'], [/rooms/, 'door'], [/\/students$/, 'grad'], [/\/teachers$/, 'user'], [/\/settings\/workers/, 'users'], [/roles/, 'briefcase'], [/general/, 'settings2'], [/holidays/, 'calDays'], [/print/, 'print'], [/contract/, 'fileSign'], [/payment-types/, 'card'], [/reasons/, 'flag'], [/tags/, 'tag'], [/level-test/, 'target'], [/modules/, 'boxes'], [/vocab/, 'languages'], [/library/, 'library'], [/forms/, 'formInput'], [/chat/, 'messages'], [/billing/, 'receipt'], [/integration/, 'plug'], [/market/, 'store'], [/reports/, 'chart']];
const itemIcon = (href, fallback) => (ITEM_ICONS.find(([re]) => re.test(href)) || [, fallback])[1];
// ---- Menyu tartibi: sichqoncha bilan sudrab o'zgartiriladi, sozlamalarda (serverda) saqlanadi, «Qulflash» bilan muzlatiladi
const menuSet = () => (S.data.settings || [])[0] || {};
const byOrder = (arr, order, keyOf) => { if (!order || !order.length) return arr; const pos = k => { const i = order.indexOf(k); return i < 0 ? 1e6 : i; }; return arr.map((x, i) => [x, i]).sort((a, b) => pos(keyOf(a[0])) - pos(keyOf(b[0])) || a[1] - b[1]).map(a => a[0]); };
function orderedNav() {
  const o = menuSet().menuOrder || {};
  return byOrder(NAV, o.sections, n => n.key).map(n => n.groups ? { ...n, groups: byOrder(n.groups, (o.groups || {})[n.key], g => g.title || '').map(g => ({ ...g, items: byOrder(g.items, (o.items || {})[`${n.key}:${g.title || ''}`], it => it[1]) })) } : n);
}
function sideHTML(n) {
  if (n.href) return `<a class="side-item side-head" href="#${n.href}" data-top="${n.key}" data-dk="${n.key}" title="${esc(n.label)}">${ico(n.icon)}<span>${n.label}</span></a>`;
  const many = n.groups.length > 1;
  const count = n.groups.reduce((t, g) => t + g.items.length, 0);
  const cols = many ? (count > 24 ? 3 : count > 10 ? 2 : 1) : 1;
  const links = (g, t) => `<div class="side-items" data-ibox="${esc(n.key + ':' + t)}">${g.items.map(([l, h]) => `<a href="#${h}" data-dk="${h}"><span class="sl-ico">${ico(itemIcon(h, n.icon))}</span><span class="sl-txt">${esc(l)}</span>${chevR}</a>`).join('')}</div>`;
  const body = n.groups.map(g => { const t = g.title || ''; if (!(many && g.title)) return links(g, t); const k = `${n.key}:${t}`; return `<div class="side-g" data-g="${esc(k)}" data-dk="${esc(t)}"><div class="side-grp">${esc(g.title)}</div><div class="side-gl">${links(g, t)}</div></div>`; }).join('');
  return `<div class="side-sec" data-sec="${n.key}" data-dk="${n.key}"><button type="button" class="side-head" aria-haspopup="menu" title="${esc(n.label)}">${ico(n.icon)}<span>${n.label}</span>${chevR}</button>`
    + `<div class="side-sub cols-${cols}" role="menu"><div class="fly-head"><div class="fly-ico">${ico(n.icon)}</div><div><h3>${esc(n.label)}</h3><p>Bo'limni tanlang</p></div></div><div class="fly-div"></div><div class="fly-body" data-gbox="${n.key}">${body}</div></div></div>`;
}
// Sudrab tashlash: faqat bir xil ota konteyner ichida (bo'limlar, guruhlar, sahifalar)
function enableMenuDrag(sb) {
  const locked = !!menuSet().menuLocked;
  sb.classList.toggle('editable', !locked);
  if (locked) return;
  let drag = null;
  sb.querySelectorAll('[data-dk]').forEach(el => {
    el.draggable = true;
    el.addEventListener('dragstart', e => { e.stopPropagation(); drag = el; el.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', el.dataset.dk); });
    el.addEventListener('dragend', async e => {
      e.stopPropagation(); el.classList.remove('dragging'); if (!drag) return; drag = null;
      const kids = box => [...box.children].filter(c => c.dataset.dk).map(c => c.dataset.dk);
      const order = { sections: kids(sb.querySelector('.side-list')), groups: {}, items: {} };
      sb.querySelectorAll('[data-gbox]').forEach(b => { const g = kids(b).filter(Boolean); if (g.length) order.groups[b.dataset.gbox] = g; });
      sb.querySelectorAll('[data-ibox]').forEach(b => { order.items[b.dataset.ibox] = kids(b); });
      const set = menuSet(); await save('settings', { ...set, menuOrder: order }); toast('Menyu tartibi saqlandi', 'ok');
    });
  });
  sb.addEventListener('dragover', e => {
    if (!drag) return; const over = e.target.closest('[data-dk]'); if (!over || over === drag) return;
    let t = over; while (t && t.parentElement !== drag.parentElement) t = t.parentElement?.closest('[data-dk]');
    if (!t || t === drag) return; e.preventDefault();
    const r = t.getBoundingClientRect(); const after = e.clientY > r.top + r.height / 2;
    t.parentElement.insertBefore(drag, after ? t.nextSibling : t);
  });
  sb.addEventListener('drop', e => e.preventDefault());
}

function shell() {
  const st = (S.data.settings || [])[0] || {};
  root.innerHTML = `<div id="app">
    <aside class="sidebar" id="sb"><a class="logo" href="#/" title="${esc(st.center || 'Tashkent Topexpert Technikum')}"><img src="/img/tt-logo.jpg" alt="${esc(st.center || 'Tashkent Topexpert Technikum')}" draggable="false"></a>
      <nav class="side-list">${orderedNav().map(sideHTML).join('')}</nav>
      <div class="side-lock" id="slock">${menuSet().menuLocked ? `<button type="button" class="side-lock-btn" data-unlock title="Menyu tartibi qulflangan. Bosing — tartibni o'zgartirishni yoqish">${ico('lock')}<span>Ochish</span></button>` : `<button type="button" class="side-lock-btn on" data-lock title="Bo'lim va sahifalarni sichqoncha bilan sudrab joyini o'zgartiring. Bosing — tartibni qulflash">${ico('move')}<span>Qulflash</span></button>`}</div></aside><div class="sb-back" id="sbb"></div>
    <div class="main">
      <div class="topbar"><button class="icon-btn mnu" id="mnu" title="Menyu">${ico('menu')}</button><div class="search"><input id="gs" placeholder="${innerWidth < 700 ? 'Qidirish…' : "Qidirish (talaba, guruh, o'qituvchi, lid, telefon)  —  Ctrl+K"}"><div class="sresults hidden" id="gsr"></div></div>
        <button type="button" class="chip chip-btn ${S.user.branch?.id ? 'br-on' : ''}" id="brc" title="Filiallar — boshqa filialga o'tish yoki yangi filial qo'shish">${esc(S.user.branch?.name || st.center || 'Tashkent Topexpert Technikum')}</button>
        <a class="icon-btn" href="#/schedule" title="Dars jadvali">${ico('calDays')}</a>
        <a class="icon-btn" href="#/archive/student" title="Arxiv">${ico('archive')}</a>
        <a class="icon-btn" href="#/notifications" title="Xabarlar">${ico('bell')}${(S.data.notifications || []).some(n => !n.read) ? '<i class="dot"></i>' : ''}</a>
        <a class="icon-btn" href="#/tasks" title="Vazifalar">${ico('task')}</a>
        <div class="avatar" id="av"></div></div>
      <div class="content" id="view"></div>
      <div class="footer"><span>${ico('user').replace('<svg', '<svg width="14" height="14"')} Texnik yordam</span><b style="color:var(--primary)">Topex CRM</b></div>
    </div></div>`;
  // Akkordeon menyu: bo'lim sarlavhasi bosilsa ichi ochiladi / yopiladi
  const sb = root.querySelector('#sb'), sbb = root.querySelector('#sbb');
  const closeMob = () => { sb.classList.remove('open'); sbb.classList.remove('open'); };
  root.querySelector('#mnu').onclick = () => { sb.classList.toggle('open'); sbb.classList.toggle('open'); };
  sbb.onclick = closeMob;
  // Bo'lim menyusi: sichqoncha ustiga borganda ochiladi, chiqib ketganda yopiladi; bosish ham ochadi/yopadi (telefon uchun)
  root.querySelectorAll('[data-sec]').forEach(el => {
    el.querySelector('.side-head').onclick = e => { e.stopPropagation(); el.classList.contains('open') ? closeSec(el) : openSec(el); };
    el.addEventListener('mouseenter', () => { if (window.matchMedia('(hover:hover)').matches) openSec(el); });
    el.addEventListener('mouseleave', () => { clearTimeout(closeTimer); closeTimer = setTimeout(() => closeSec(el), 160); });
  });
  sb.addEventListener('scroll', () => root.querySelectorAll('.side-sec.open').forEach(placeFly));
  if (!window.__sbWired) { window.__sbWired = true; window.addEventListener('resize', () => document.querySelectorAll('.side-sec.open').forEach(placeFly)); document.addEventListener('keydown', e => e.key === 'Escape' && closeAllSecs()); document.addEventListener('click', e => { if (!e.target.closest('.side-sec')) closeAllSecs(); }); }
  enableMenuDrag(sb);
  root.querySelector('#brc').onclick = branchModal;
  const relock = async v => { await save('settings', { ...menuSet(), menuLocked: v }); toast(v ? 'Menyu tartibi qulflandi' : "Menyu tartibini o'zgartirish yoqildi", 'ok'); shell(); route(); };
  root.querySelector('[data-lock]')?.addEventListener('click', () => relock(true));
  root.querySelector('[data-unlock]')?.addEventListener('click', () => relock(false));
  root.querySelectorAll('.sidebar a').forEach(a => a.addEventListener('click', () => { closeAllSecs(); setTimeout(closeMob, 50); }));
  const av = root.querySelector('#av'); setHeaderAvatar();
  av.onclick = e => { e.stopPropagation(); const old = root.querySelector('.menu'); if (old) return old.remove(); const m = document.createElement('div'); m.className = 'menu'; m.innerHTML = `<div style="padding:8px 12px;border-bottom:1px solid var(--line);margin-bottom:4px"><b>${esc(S.user.fullname)}</b><br><small class="muted">${esc(S.user.phone || '')}</small></div><a href="#/profile">Profil va hisob</a><a href="#/billing">Tarif va to'lov</a><a href="#/feedback">Takliflar</a><button id="lo">Chiqish</button>`; root.querySelector('.main').appendChild(m); m.querySelectorAll('a').forEach(a => a.onclick = () => m.remove()); m.querySelector('#lo').onclick = async () => { await api('/api/logout', 'POST'); S.user = null; location.hash = '#/login'; }; };
  document.addEventListener('click', () => root.querySelector('.menu')?.remove());
  globalSearch();
}

// Filiallar oynasi: ro'yxat + yangi filial qo'shish (o'qituvchi/xodim formasidagi «Filial» tanlovida chiqadi)
function branchModal() {
  const curId = S.user.branch?.id || '';
  const bl = () => S.user.branches || branchList().map((name, i) => ({ id: i ? null : '', name, main: !i }));
  const manage = !!S.user.ceo && !S.user.b; // nomini o'zgartirish va o'chirish — faqat asosiy filial CEO'si
  const list = () => bl().map(b => { const on = b.id === curId, can = !on && b.id != null;
    const act = manage && !b.main && b.id ? `<div class="br-act"><button type="button" class="br-ib" data-bre="${esc(b.id)}" title="Nomini o'zgartirish" aria-label="«${esc(b.name)}» nomini o'zgartirish">${ico('edit')}</button><button type="button" class="br-ib br-del" data-brd="${esc(b.id)}" title="Filialni o'chirish" aria-label="«${esc(b.name)}» filialini o'chirish">${ico('trash')}</button></div>` : '';
    return `<div class="br-row br-card ${on ? 'on' : ''} ${can ? 'can' : ''}" ${can ? `data-card="${esc(b.id)}"` : ''}><span class="br-ico">${ico('building')}</span><div class="br-name"><b>${esc(b.name)}</b>${b.main ? '<span class="badge pri">Asosiy</span>' : ''}</div>${act}${on ? '<span class="badge ok">Hozir ochiq</span>' : can ? `<button type="button" class="br-goto" data-br="${esc(b.id)}" title="Shu filialga o'tish">O'tish →</button>` : ''}</div>`; }).join('');
  const nameOfBr = id => bl().find(b => b.id === id)?.name || '';
  const after = (ov, r, reload) => { S.user.branches = r.branches; if (reload) { location.hash = '#/'; location.reload(); return; } ov.querySelector('.br-list').innerHTML = list(); ov._bind(); };
  const rename = (ov, id) => { const old = nameOfBr(id);
    modal({ title: "Filial nomini o'zgartirish", size: 'sm', okText: 'Saqlash', body: `<div class="fld"><label for="bren">Filial nomi *</label><input id="bren" value="${esc(old)}" autocomplete="off"></div>`,
      onMount: m => { const i = m.querySelector('#bren'); i.select(); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('[data-ok]').click(); } }); },
      onOk: async m => { const name = m.querySelector('#bren').value.trim().replace(/\s+/g, ' '); if (!name) throw new Error('Filial nomini kiriting'); if (name === old) return;
        const r = await api('/api/branches/' + id, 'PUT', { name }); toast(`Filial nomi «${name}» ga o'zgartirildi`, 'ok'); after(ov, r, id === curId); } }); };
  const remove = (ov, id) => { const nm = nameOfBr(id);
    modal({ title: "Filialni o'chirish", size: 'sm', okText: "O'chirish", body: `<p style="margin:0 0 10px">«<b>${esc(nm)}</b>» filiali va uning barcha ma'lumotlari (o'quvchilar, guruhlar, to'lovlar, xodimlar) ro'yxatdan olib tashlanadi. Shu filial xodimlari tizimga kira olmaydi.</p><p class="muted" style="margin:0 0 10px;font-size:13px">Ma'lumotlar bazasi serverdagi zaxira papkasida saqlanib qoladi.</p><div class="fld"><label for="brdc">Tasdiqlash uchun filial nomini yozing: <b>${esc(nm)}</b></label><input id="brdc" autocomplete="off"></div>`,
      onMount: m => { const ok = m.querySelector('[data-ok]'); ok.classList.add('danger'); ok.disabled = true; m.querySelector('#brdc').oninput = e => { ok.disabled = e.target.value.trim().toLowerCase() !== nm.toLowerCase(); }; },
      onOk: async m => { const r = await api('/api/branches/' + id, 'DELETE', { confirm: m.querySelector('#brdc').value.trim() }); toast(`«${nm}» filiali o'chirildi`, 'ok'); after(ov, r, r.left || id === curId); } }); };
  const go = async id => { try { await api('/api/branch', 'POST', { id }); toast('Filialga o\'tilmoqda…', 'ok'); location.hash = '#/'; location.reload(); } catch (e) { toast(e.message, 'err'); } };
  if (S.user.b) return modal({ title: 'Filial', size: 'sm', okText: 'Yopish', body: `<div class="br-list">${list()}</div><p class="muted" style="margin:10px 0 0;font-size:13px">Siz shu filial xodimisiz — boshqa filialga o'tish mumkin emas.</p>`, onOk: () => {} });
  modal({ title: 'Filiallar', size: 'sm', okText: "Filial qo'shish",
    body: `<p class="muted" style="margin:0 0 10px;font-size:13px">Har bir filial — alohida ma'lumotlar bazasi. Filialni bosib, unga o'ting.</p><div class="br-list">${list()}</div><div class="fld" style="margin-top:14px"><label for="brn">Yangi filial nomi *</label><input id="brn" placeholder="Masalan: Chilonzor filiali" autocomplete="off"></div>`,
    onMount: ov => { const bind = () => { ov.querySelectorAll('[data-br]').forEach(b => b.onclick = e => { e.stopPropagation(); go(b.dataset.br); }); ov.querySelectorAll('[data-card]').forEach(c => c.onclick = e => { if (!e.target.closest('.br-act')) go(c.dataset.card); }); ov.querySelectorAll('[data-bre]').forEach(b => b.onclick = () => rename(ov, b.dataset.bre)); ov.querySelectorAll('[data-brd]').forEach(b => b.onclick = () => remove(ov, b.dataset.brd)); }; bind(); ov._bind = bind; const i = ov.querySelector('#brn'); i.focus(); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ov.querySelector('[data-ok]').click(); } }); },
    onOk: async ov => {
      const name = ov.querySelector('#brn').value.trim().replace(/\s+/g, ' ');
      if (!name) throw new Error('Filial nomini kiriting');
      if (branchList().some(b => b.toLowerCase() === name.toLowerCase())) throw new Error('Bunday filial allaqachon bor');
      const r = await api('/api/branches', 'POST', { name }); S.user.branches = r.branches;
      toast(`«${name}» filiali qo'shildi`, 'ok'); ov.querySelector('.br-list').innerHTML = list(); ov._bind(); ov.querySelector('#brn').value = ''; return false;
    } });
}

function globalSearch() {
  const gs = root.querySelector('#gs'), box = root.querySelector('#gsr');
  gs.oninput = () => {
    const q = gs.value.trim().toLowerCase(); if (q.length < 2) return box.classList.add('hidden');
    const out = [];
    const add = (col, label, route, f) => (S.data[col] || []).forEach(r => { if (f(r).toLowerCase().includes(q)) out.push(`<a href="#${route(r)}">${esc(r.fullname || r.name)}<small>${label}${r.phone ? ' · ' + esc(r.phone) : ''}</small></a>`); });
    add('students', 'Talaba', r => '/students/' + r.id, r => (r.fullname || '') + (r.phone || ''));
    add('groups', 'Guruh', r => '/groups/' + r.id, r => r.name || '');
    add('teachers', "O'qituvchi", r => '/teachers/' + r.id, r => (r.fullname || '') + (r.phone || ''));
    add('lids', 'Lid', () => '/lids', r => (r.name || '') + (r.phone || ''));
    add('workers', 'Xodim', () => '/settings/workers', r => (r.fullname || '') + (r.phone || ''));
    box.innerHTML = out.slice(0, 12).join('') || '<a>Hech narsa topilmadi</a>'; box.classList.remove('hidden');
    box.querySelectorAll('a').forEach(a => a.onclick = () => { box.classList.add('hidden'); gs.value = ''; });
  };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); gs.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) box.classList.add('hidden'); });
}

function markActive() {
  const h = location.hash.slice(1) || '/';
  const links = [...root.querySelectorAll('.side-sub a')];
  // eng uzun mos keladigan havola faol bo'ladi (masalan /groups/42 -> Guruhlar)
  let best = null, bl = -1;
  links.forEach(a => { const p = a.getAttribute('href').slice(1); if ((h === p || h.startsWith(p + '/')) && p.length > bl) { best = a; bl = p.length; } });
  links.forEach(a => a.classList.toggle('active', a === best));
  root.querySelectorAll('[data-top]').forEach(a => a.classList.toggle('active', h === '/' && a.dataset.top === 'dash'));
  // Faol sahifa joylashgan bo'lim panelda belgilanadi (menyu o'zi ochilib qolmaydi)
  root.querySelectorAll('[data-sec]').forEach(sec => sec.classList.toggle('has-active', !!best && sec.contains(best)));
  root.querySelectorAll('[data-g]').forEach(g => g.classList.toggle('has-active', !!best && g.contains(best)));
}

let rendering = 0;
async function route() {
  const h = location.hash.slice(1) || '/';
  if (h === '/login') return loginView();
  if (!S.user) { try { S.user = await api('/api/me'); } catch { try { S.user = await api('/api/login', 'POST', {}); } catch { return (location.hash = '#/login'); } } }
  await loadIfStale(); // birinchi kirishda va har daqiqada bir marta yangilanadi; saqlashlar keshni o'zi yangilaydi
  if (!root.querySelector('#view')) shell();
  const view = root.querySelector('#view'); const my = ++rendering;
  const m = match(h) || match('/404');
  markActive();
  try { await m.fn(view, m.params); } catch (e) { if (my === rendering) view.innerHTML = `<div class="card"><h3>Xatolik</h3><p class="neg">${esc(e.message)}</p></div>`; console.error(e); }
  window.scrollTo(0, 0);
}
function boot() { route(); }
window.addEventListener('hashchange', () => { if ((location.hash.slice(1) || '/') !== '/login' && !root.querySelector('#view') && S.user) shell(); route(); });
route();
