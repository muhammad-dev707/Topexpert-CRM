// Yadro: API, store, yordamchilar, modal, forma, jadval
import { ICONS } from './icons.js';
export const S = { data: {}, arch: null, user: null };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = n => (Math.round(Number(n) || 0)).toLocaleString('ru-RU').replace(/ /g, ' ');
export const som = n => money(n) + " so'm";
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
export const fdate = d => d ? String(d).slice(0, 10) : '—';
export const sum = (a, f = x => x) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
export const by = (col, id) => (S.data[col] || []).find(x => x.id === Number(id));
export const nameOf = (col, id, k = 'name') => { const r = by(col, id); return r ? (r[k] || r.fullname || r.name) : '—'; };
export const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const DAYS_JS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

export async function api(url, method = 'GET', body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  if (r.status === 401 && !url.includes('login') && !url.endsWith('/api/me')) { S.user = null; location.hash = '#/login'; throw new Error('401'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Xatolik');
  return j;
}
// Butun bazani bir yo'la olish (kirishda, sahifa yangilanganda va har 60 soniyada bir marta — boshqa xodimlar o'zgarishlarini ko'rish uchun)
export async function load() { S.data = await api('/api/all'); S.loadedAt = Date.now(); }
export const loadIfStale = async (ms = 60000) => { if (!S.data.students || Date.now() - (S.loadedAt || 0) > ms) await load(); };
export async function loadArchive() { S.arch = await api('/api/all?archived=1'); }
// Mahalliy keshni yangilash: server qaytargan yozuvni joyiga qo'yadi (butun bazani qayta yuklamasdan)
export function putLocal(col, rec) {
  if (!rec || rec.id == null) return;
  const arr = S.data[col] || (S.data[col] = []); const i = arr.findIndex(x => x.id === rec.id);
  if (rec._archived) { if (i >= 0) arr.splice(i, 1); return; }
  if (i >= 0) arr[i] = rec; else arr.push(rec);
}
export const dropLocal = (col, id) => { const arr = S.data[col] || []; const i = arr.findIndex(x => x.id === Number(id)); if (i >= 0) arr.splice(i, 1); };
export const save = async (col, obj) => { const r = obj.id ? await api(`/api/${col}/${obj.id}`, 'PUT', obj) : await api(`/api/${col}`, 'POST', obj); putLocal(col, r); return r; };
export const archive = async (col, id) => { await api(`/api/${col}/${id}`, 'DELETE'); dropLocal(col, id); };
// Server biznes amallari (to'lov, chegirma, guruhga qo'shish, oylik hisob, tanga) — balansni server hisoblaydi
export async function op(name, body) {
  const r = await api(`/api/ops/${name}`, 'POST', body);
  for (const [col, recs] of Object.entries(r.changed || {})) recs.forEach(x => putLocal(col, x));
  for (const [col, ids] of Object.entries(r.removed || {})) ids.forEach(id => dropLocal(col, id));
  return r;
}

export function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

// ---- Ikonkalar (24x24 stroke)
// Ikonkalar Lucide to'plamidan (icons.js). Noma'lum nom berilsa — ro'yxat ikonkasi.
export const ico = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.list}</svg>`;

// ---- Modal
let modalSeq = 0;
export function modal({ title, body, size = '', footer = true, okText = 'Saqlash', cancelText = 'Bekor qilish', onOk, onMount, extra = '' }) {
  const id = 'm' + (++modalSeq);
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = id;
  ov.innerHTML = `<div class="modal ${size}"><header><h3>${title}</h3><button class="x" data-close>&times;</button></header><div class="body">${body}</div>${footer ? `<footer>${extra}<button class="btn" data-close>${cancelText}</button><button class="btn primary" data-ok>${okText}</button></footer>` : ''}</div>`;
  const close = () => ov.remove();
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  ov.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  const okb = ov.querySelector('[data-ok]');
  if (okb) okb.onclick = async () => { okb.disabled = true; try { const r = await onOk?.(ov, close); if (r !== false) close(); } catch (e) { toast(e.message, 'err'); } okb.disabled = false; };
  document.body.appendChild(ov); onMount?.(ov, close);
  ov.querySelector('input:not([type=hidden]),select,textarea')?.focus();
  return { el: ov, close };
}
// Joriy foydalanuvchining profil rasmi (yo'q bo'lsa — bo'sh) va bosh sahifa yuqorisidagi avatarni yangilash
export const myAvatar = () => { if (!S.user) return ''; if (S.user.avatar !== undefined) return S.user.avatar || ''; const r = (S.data[S.user.isTeacher ? 'teachers' : 'workers'] || []).find(x => x.id === S.user.id); return (r && r.avatar) || ''; };
export const setHeaderAvatar = () => { const av = document.getElementById('av'); if (!av) return; const a = myAvatar(); const ini = (S.user?.fullname || 'A').split(' ').map(w => w[0]).slice(0, 2).join(''); av.classList.toggle('has-img', !!a); av.innerHTML = a ? `<img src="${esc(a)}" alt="">` : esc(ini); };
export const confirmBox = (msg, onYes, okText = 'Ha') => modal({ title: 'Tasdiqlang', size: 'sm', body: `<p style="margin:0">${msg}</p>`, okText, onOk: onYes });

// ---- Forma generatori
// field: {key,label,type:text|number|date|tel|password|select|multi|textarea|checkbox|color|time|email|days, options:[...]|ref:'col', refLabel, full, required, default, placeholder}
export function optionsOf(f) {
  if (f.options) return f.options.map(o => typeof o === 'object' ? o : { value: o, label: o });
  if (f.ref) return (S.data[f.ref] || []).filter(x => !f.filter || f.filter(x)).map(x => ({ value: x.id, label: x[f.refLabel || 'name'] ?? x.fullname ?? x.name }));
  return [];
}
// Summa maydoni: yozish davomida xonalarga bo'linadi (7 500 000); qiymati — raqam
export const numOf = v => Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0;
export const fmtMoney = v => { const d = String(v ?? '').replace(/\D/g, ''); return d ? d.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ''; };
export function moneyInput(el) {
  const pos = el.selectionStart ?? el.value.length, before = el.value.slice(0, pos).replace(/\D/g, '').length;
  const nv = fmtMoney(el.value); if (nv === el.value) return; el.value = nv;
  let i = 0, seen = 0; while (i < nv.length && seen < before) { if (/\d/.test(nv[i])) seen++; i++; }
  try { el.setSelectionRange(i, i); } catch {}
}
if (typeof document !== 'undefined') document.addEventListener('input', e => { if (e.target?.matches?.('input[data-money]')) moneyInput(e.target); });
export function fieldHTML(f, v) {
  const id = 'f_' + f.key; const req = f.required ? ' *' : '';
  const lab = `<label for="${id}">${f.label}${req}</label>`;
  const val = v ?? f.default ?? '';
  let inp = '';
  if (f.type === 'section') return `<div class="fld full form-sec">${esc(f.label)}</div>`;
  switch (f.type) {
    case 'textarea': inp = `<textarea id="${id}" name="${f.key}" rows="3">${esc(val)}</textarea>`; break;
    case 'select': inp = `<select id="${id}" name="${f.key}"><option value="">${f.placeholder || 'Tanlang...'}</option>${optionsOf(f).map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`; break;
    case 'multi': case 'days': {
      const opts = f.type === 'days' ? DAYS.map(d => ({ value: d, label: d })) : optionsOf(f); const cur = (Array.isArray(val) ? val : []).map(String);
      inp = `<div class="chk" data-multi="${f.key}">${opts.map(o => `<label><input type="checkbox" value="${esc(o.value)}" ${cur.includes(String(o.value)) ? 'checked' : ''}>${esc(o.label)}</label>`).join('')}</div>`; break;
    }
    case 'checkbox': return `<div class="fld ${f.full ? 'full' : ''}"><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" name="${f.key}" ${val === true || val === 'true' ? 'checked' : ''}> ${f.label}</label></div>`;
    case 'file': {
      const existing = val && typeof val === 'object' ? val : null;
      inp = `<div class="file-drop" data-file-drop="${esc(f.key)}">${existing ? `<div class="file-current"><a href="${esc(existing.data || '#')}" download="${esc(existing.name || f.label)}" title="Faylni yuklab olish">${ico('download')}<span>${esc(existing.name || 'Yuklangan fayl')}</span></a><button type="button" class="file-remove" data-remove-file="${esc(f.key)}" title="Faylni olib tashlash">${ico('x')}</button></div>` : ''}<label class="file-picker" for="${id}">${ico('upload')}<span><b>Fayl tanlash</b><small>PDF, JPG yoki PNG · max 5 MB</small></span></label><input id="${id}" name="${f.key}" type="file" accept="${esc(f.accept || '*')}" data-file-field="${esc(f.key)}"></div><input type="hidden" name="${f.key}_existing" value="${esc(existing ? JSON.stringify(existing) : '')}">`;
      break;
    }
    case 'district': {
      const districtOptions = val ? [val] : [];
      inp = `<select id="${id}" name="${f.key}" data-district-region="${esc(f.regionKey || 'region')}" ${f.required ? 'required' : ''}><option value="">${esc(f.placeholder || 'Tumanni tanlang')}</option>${districtOptions.map(x => `<option value="${esc(x)}" selected>${esc(x)}</option>`).join('')}</select>`;
      break;
    }
    default:
      if (f.type === 'money') {
        inp = `<input id="${id}" name="${f.key}" type="text" inputmode="numeric" autocomplete="off" data-money value="${esc(fmtMoney(val))}" placeholder="${esc(f.placeholder || '0')}">`;
      } else if (f.type === 'tel') {
        const rawPhone = String(val || '').startsWith('+998') ? String(val).replace(/^\+998\s*/, '') : String(val || '').replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
        const phoneDigits = rawPhone.replace(/\D/g, '').slice(0, 9);
        const phoneValue = phoneDigits ? phoneDigits.replace(/^(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2-$3-$4') : '';
        inp = `<span class="phone-field"><span>+998</span><input id="${id}" name="${f.key}" type="tel" inputmode="numeric" pattern="[0-9 -]*" maxlength="12" value="${esc(phoneValue)}" placeholder="${esc(f.placeholder || '90 123-45-67')}" ${f.step ? `step="${f.step}"` : ''}></span>`;
      } else {
        inp = `<input id="${id}" name="${f.key}" type="${f.type || 'text'}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.step ? `step="${f.step}"` : ''}>`;
      }
  }
  return `<div class="fld ${f.full || ['textarea', 'multi', 'days'].includes(f.type) ? 'full' : ''}">${lab}${inp}${f.hint ? `<small class="muted fld-hint">${esc(f.hint)}</small>` : ''}</div>`;
}
export const formHTML = (fields, rec = {}) => {
  const html = `<form class="form-grid" data-nosubmit>${fields.map(f => fieldHTML(f, rec[f.key])).join('')}</form>`;
  queueMicrotask(() => {
    // Bog'liq ro'yxat: f.optionsBy = { key: 'department', fn: value => [variantlar] } — asosiy maydon o'zgarsa variantlar yangilanadi
    for (const f of fields.filter(x => x.optionsBy)) {
      document.querySelectorAll(`select[name="${f.key}"]`).forEach(sel => {
        const form = sel.closest('form'); const parent = form?.querySelector(`[name="${f.optionsBy.key}"]`);
        if (!parent || sel.dataset.optsBound) return; sel.dataset.optsBound = '1';
        const sync = () => {
          const cur = sel.value; const opts = f.optionsBy.fn(parent.value).map(o => typeof o === 'object' ? o : { value: o, label: o });
          sel.innerHTML = `<option value="">${parent.value ? (f.placeholder || 'Tanlang...') : 'Avval ' + esc(String(f.optionsBy.label || 'asosiy maydonni').toLowerCase()) + ' tanlang'}</option>` + opts.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
          if (opts.some(o => String(o.value) === cur)) sel.value = cur;
        };
        parent.addEventListener('change', sync); sync();
      });
    }
    document.querySelectorAll('[data-remove-file]').forEach(button => {
      button.addEventListener('click', () => {
        const form = button.closest('form');
        const key = button.dataset.removeFile;
        const hidden = form?.querySelector(`[name="${key}_existing"]`);
        if (hidden) hidden.value = '';
        const input = form?.querySelector(`[name="${key}"]`);
        if (input) input.value = '';
        button.closest('.file-current')?.remove();
      });
    });
    document.querySelectorAll('[data-file-field]').forEach(input => {
      const f = fields.find(x => x.key === input.dataset.fileField);
      const form = input.closest('form');
      if (f?.dependsOn) {
        const status = form?.querySelector(`[name="${f.dependsOn}"]`);
        const fileFld = input.closest('.fld');
        const update = () => {
          if (fileFld) fileFld.hidden = status?.value !== f.dependsValue;
        };
        status?.addEventListener('change', update);
        update();
      }
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
          input.value = '';
          toast('Fayl hajmi 5 MB dan oshmasligi kerak', 'err');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const hidden = form?.querySelector(`[name="${f.key}_existing"]`);
          if (hidden) hidden.value = JSON.stringify({ name: file.name, type: file.type, data: reader.result, size: file.size });
          const drop = input.closest('.file-drop');
          const oldCurrent = drop?.querySelector('.file-current');
          oldCurrent?.remove();
          const current = document.createElement('div');
          current.className = 'file-current';
          current.innerHTML = `<a href="${reader.result}" download="${esc(file.name)}">${ico('download')}<span>${esc(file.name)}</span></a><button type="button" class="file-remove" data-remove-file="${esc(f.key)}" title="Faylni olib tashlash">${ico('x')}</button>`;
          drop?.insertBefore(current, drop.querySelector('.file-picker'));
          current.querySelector('[data-remove-file]')?.addEventListener('click', () => {
            if (hidden) hidden.value = '';
            input.value = '';
            current.remove();
          });
        };
        reader.readAsDataURL(file);
      });
    });
    document.querySelectorAll('select[data-district-region]').forEach(districtSelect => {
      if (districtSelect.dataset.dBound) return; districtSelect.dataset.dBound = '1';
      const form = districtSelect.closest('form') || districtSelect.closest('.modal') || document;
      const regionSelect = form.querySelector(`select[name="${districtSelect.dataset.districtRegion || 'region'}"]`);
      if (!regionSelect) return;
      const updateDistrict = () => {
        const current = districtSelect.value;
        const districts = globalThis.DISTRICT_OPTIONS?.[regionSelect.value] || [];
        districtSelect.innerHTML = `<option value="">Tumanni tanlang</option>${districts.map(x => `<option value="${esc(x)}" ${x === current ? 'selected' : ''}>${esc(x)}</option>`).join('')}`;
      };
      regionSelect.addEventListener('change', updateDistrict);
      updateDistrict();
    });
    document.querySelectorAll('.phone-field input').forEach(input => {
      if (input.dataset.phoneBound) return;
      input.dataset.phoneBound = '1';
      const formatPhone = () => {
        const digits = input.value.replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
        input.value = digits.replace(/^(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2-$3-$4');
      };
      input.addEventListener('input', formatPhone);
      input.addEventListener('paste', e => {
        e.preventDefault();
        const digits = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
        input.value = digits.replace(/^(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2-$3-$4');
      });
    });
  });
  return html;
};
export function readForm(root, fields) {
  const out = {};
  for (const f of fields) {
    if (f.type === 'section') continue;
    if (f.type === 'multi' || f.type === 'days') { out[f.key] = [...root.querySelectorAll(`[data-multi="${f.key}"] input:checked`)].map(i => f.ref || (f.options && typeof f.options[0] === 'object') ? Number(i.value) || i.value : i.value); if (f.required && !out[f.key].length) throw new Error(`"${f.label}" tanlanishi shart`); continue; }
    const el = root.querySelector(`[name="${f.key}"]`); if (!el) continue;
    if (f.type === 'file') {
      const existingHidden = root.querySelector(`[name="${f.key}_existing"]`);
      let existing = null;
      try { existing = existingHidden?.value ? JSON.parse(existingHidden.value) : null; } catch {}
      if (f.dependsOn) {
        const status = root.querySelector(`[name="${f.dependsOn}"]`);
        if (status?.value !== f.dependsValue) existing = null;
      }
      out[f.key] = existing;
      continue;
    }
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (f.type === 'tel') {
      const digits = String(v || '').replace(/\D/g, '').replace(/^998/, '').slice(0, 9);
      if (digits) v = '+998 ' + digits;
      if (f.required && digits.length !== 9) throw new Error(`"${f.label}" to'liq telefon raqam bo'lishi kerak (+998 va 9 raqam)`);
    }
    if (f.type === 'money') v = String(v).replace(/\D/g, '') === '' ? null : numOf(v);
    else if (el.type === 'number') v = v === '' ? null : Number(v);
    else if (f.type === 'select' && f.ref && v !== '') v = Number(v);
    else if (f.type === 'select' && f.numeric && v !== '') v = Number(v);
    if (f.required && (v === '' || v === null)) throw new Error(`"${f.label}" to'ldirilishi shart`);
    out[f.key] = v;
  }
  return out;
}
// Yaratish/tahrirlash modalini ochadi
export function editModal({ col, title, fields, rec = {}, size, after, transform, extraBody = '' }) {
  // Xodim/o'qituvchi tahrirlanganda: «+ Parolni tahrirlash» tugmasi (yangi qo'shishda parol maydoni yo'q)
  const pwEdit = col === 'teachers' || col === 'workers', isNew = !rec.id;
  const pwHTML = pwEdit ? `<div class="pw-edit">${isNew ? '<label style="font-weight:600">Parol (tizimga kirish uchun)</label>' : '<button type="button" class="btn sm pw-toggle" data-pw-toggle>+ Parolni tahrirlash</button>'}
    <div class="pw-box" ${isNew ? '' : 'hidden'}><label class="pw-inp"><input type="password" data-pw-new autocomplete="new-password" placeholder="Yangi parol qo'shish"><button type="button" class="pw-eye" data-pw-eye title="Parolni ko'rsatish">${ico('eye')}</button></label>
    <small class="muted">${isNew ? "Kamida 6 belgi. Parol qo'yilmasa, xodim tizimga kira olmaydi (keyin «Tahrirlash»da qo'yish mumkin)." : "Kamida 6 belgi. Saqlangach eski parol bilan kirib bo'lmaydi — faqat shu yangi parol ishlaydi."}</small></div></div>` : '';
  return modal({
    title: title || (rec.id ? 'Tahrirlash' : "Yangi qo'shish"), size, body: formHTML(fields, rec) + extraBody + pwHTML,
    onMount: ov => {
      if (!pwEdit) return;
      const box = ov.querySelector('.pw-box'), inp = ov.querySelector('[data-pw-new]'), tg = ov.querySelector('[data-pw-toggle]');
      if (tg) tg.onclick = () => { box.hidden = !box.hidden; tg.textContent = box.hidden ? '+ Parolni tahrirlash' : '− Parolni o\'zgartirmaslik'; if (box.hidden) inp.value = ''; else inp.focus(); };
      ov.querySelector('[data-pw-eye]').onclick = e => { const h = inp.type === 'password'; inp.type = h ? 'text' : 'password'; e.currentTarget.classList.toggle('on', h); };
    },
    onOk: async ov => {
      const np = pwEdit ? (ov.querySelector('[data-pw-new]')?.value || '') : '';
      if (np && np.length < 6) throw new Error("Parol kamida 6 belgidan iborat bo'lsin");
      let d = readForm(ov, fields); if (transform) d = transform(d, rec) || d;
      const obj = { ...rec, ...d }; delete obj.password;
      const saved = await save(col, obj);
      if (np) await api('/api/password', 'POST', { col, id: rec.id || saved?.id, password: np });
      toast(np ? 'Saqlandi, parol yangilandi' : 'Saqlandi', 'ok'); await after?.(saved); return true;
    },
  });
}

// ---- Jadval (qidiruv, saralash, sahifalash, eksport)
const tblState = {};
export function table({ id, cols, rows, perPage = 20, empty = "Ma'lumot topilmadi", onRow, searchText, foot }) {
  const st = tblState[id] = tblState[id] || { page: 1, sort: null, dir: 1 };
  let list = rows.slice();
  if (st.sort != null) { const c = cols[st.sort]; list.sort((a, b) => { const x = c.sort(a), y = c.sort(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); }
  const pages = Math.max(1, Math.ceil(list.length / perPage)); if (st.page > pages) st.page = pages;
  const view = list.slice((st.page - 1) * perPage, st.page * perPage);
  const off = (st.page - 1) * perPage;
  const head = cols.map((c, i) => `<th class="${c.sort ? 'sortable' : ''} ${c.num ? 'num' : ''}" ${c.sort ? `data-sort="${i}" data-tbl="${id}"` : ''}>${c.label}${st.sort === i ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('');
  const body = view.map((r, i) => `<tr class="${onRow ? 'clickable' : ''}" ${onRow ? `data-rowid="${r.id}"` : ''}>${cols.map(c => `<td class="${c.num ? 'num' : ''}${/^(sana|.*sanasi|yaratilgan vaqt|vaqt)$/i.test(String(c.label || '')) ? ' nowrap' : ''}">${c.render ? c.render(r, off + i + 1) : esc(r[c.key] ?? '')}</td>`).join('')}</tr>`).join('');
  let pager = '';
  if (pages > 1) { const ps = []; for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - st.page) <= 2) ps.push(p); let last = 0; pager = `<div class="pager"><span>Jami: ${list.length}</span>${ps.map(p => { const gap = p - last > 1 ? '<span>…</span>' : ''; last = p; return `${gap}<button class="${p === st.page ? 'active' : ''}" data-page="${p}" data-tbl="${id}">${p}</button>`; }).join('')}</div>`; }
  else pager = `<div class="pager"><span>Jami: ${list.length}</span></div>`;
  return `<div class="tbl-wrap" data-tblroot="${id}"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}" class="empty">${empty}</td></tr>`}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ''}</table></div>${pager}`;
}
export function tableEvents(root, rerender) {
  root.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => { const s = tblState[th.dataset.tbl]; const i = Number(th.dataset.sort); if (s.sort === i) s.dir *= -1; else { s.sort = i; s.dir = 1; } rerender(); });
  root.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { tblState[b.dataset.tbl].page = Number(b.dataset.page); rerender(); });
}
export const resetPage = id => { if (tblState[id]) tblState[id].page = 1; };

export function exportCSV(name, cols, rows) {
  const clean = v => String(v ?? '').replace(/<[^>]+>/g, '').replace(/"/g, '""');
  const csv = '﻿' + [cols.map(c => c.label).join(';'), ...rows.map((r, i) => cols.map(c => `"${clean(c.csv ? c.csv(r) : c.render ? c.render(r, i + 1) : r[c.key])}"`).join(';'))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click();
}

// ---- Hisob-kitob yordamchilari
export const studentGroups = sid => S.data.enrollments.filter(e => e.studentId === sid).map(e => ({ ...e, group: by('groups', e.groupId) })).filter(e => e.group);
export const groupSubjects = gid => (S.data.classSubjects || []).filter(x => x.groupId === gid);
// O'qituvchi dars beradigan guruhlar: sinf rahbari yoki fan o'qituvchisi
// Guruh narxi yo'nalishdan olinadi (eski guruhlarda g.price bo'lsa — zaxira)
// Yo'nalish narxi — YILLIK kontrakt; o'quv yili 10 oy, oylik = yillik / 10
export const STUDY_MONTHS = 10;
export const groupYearly = g => Number(by('directions', g?.directionId)?.price) || Number(g?.price) || 0;
export const groupPrice = g => Math.round(groupYearly(g) / STUDY_MONTHS); // oylik to'lov
// Yo'nalishning o'qish oylari (YYYY-MM), ko'pi bilan 10 ta; sana yo'q bo'lsa — joriy o'quv yili (sentabr–iyun)
export function studyMonths(g, ref = todayISO()) {
  const d = by('directions', g?.directionId) || {};
  let from = String(d.startDate || '').slice(0, 7), to = String(d.endDate || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(from)) { const [y, m] = ref.slice(0, 7).split('-').map(Number); const sy = m >= 9 ? y : y - 1; from = `${sy}-09`; to = `${sy + 1}-06`; }
  const out = []; let [y, m] = from.split('-').map(Number);
  while (out.length < STUDY_MONTHS) { const k = `${y}-${String(m).padStart(2, '0')}`; if (/^\d{4}-\d{2}$/.test(to) && k > to) break; out.push(k); if (++m > 12) { m = 1; y++; } }
  return out;
}
// Oyma-oy qarz (bitta yozilish bo'yicha). Har to'lov «qaysi oy uchun» (forMonth, bo'lmasa to'lov sanasining oyi) — avval
// shu oyga yoziladi; oylikdan ortig'i avval oldingi oylardagi qarzni, keyin keyingi oylarni yopadi. Kam bo'lsa — qolgani shu oyda qarz.
// Balansdagi to'lovdan tashqari kredit (import, chegirma) eng eski qarzdan boshlab yopadi.
// cells[m] = { own: shu oyning to'lanmagan qismi, paid: shu oyga tushgan, tot: shu oyga qadar yig'ilgan qarz } | null; debt = joriy oygacha jami
export const payMonth = p => /^\d{4}-\d{2}$/.test(p.forMonth || '') ? p.forMonth : String(p.date || '').slice(0, 7);
// Oylik chegirma (discounts.months) — shu oy to'lovidan ayiriladi; server ham xuddi shunday yechadi
export const discMonth = (sid, gid, m) => (S.data.discounts || []).reduce((x, d) => x + (d.months && Number(d.studentId) === Number(sid) && Number(d.groupId) === Number(gid) ? Number(d.months[m]) || 0 : 0), 0);
export function monthDebts(e, student, months) {
  const g = e.group || by('groups', e.groupId); const allM = studyMonths(g), curM = todayISO().slice(0, 7);
  months = months || allM.filter(m => m <= curM);
  const join = String(e.startDate || e.joinedAt || '').slice(0, 7);
  const ms = e.status === 'Sinov' ? [] : allM.filter(m => !join || m >= join);
  const monthly = e.monthlyPrice != null ? Number(e.monthlyPrice) : groupPrice(g);
  const fee = Object.fromEntries(ms.map(m => [m, Math.max(0, monthly - discMonth(e.studentId, e.groupId, m))]));
  const rem = { ...fee }, got = Object.fromEntries(ms.map(m => [m, 0]));
  const put = (m, amt) => { const x = Math.min(amt, rem[m]); rem[m] -= x; got[m] += x; return amt - x; };
  // shu guruhga tegishli to'lovlar (guruhi ko'rsatilmagan bo'lsa — talaba bitta guruhda bo'lsa shu guruhga)
  const single = (S.data.enrollments || []).filter(x => x.studentId === e.studentId).length <= 1;
  const pays = (S.data.payments || []).filter(p => p.studentId === e.studentId && (Number(p.groupId) === Number(e.groupId) || (!p.groupId && single))).sort((x, y) => String(x.date).localeCompare(String(y.date)) || x.id - y.id);
  let total = 0;
  for (const p of pays) {
    let amt = Number(p.amount) || 0; total += amt; if (!ms.length || amt <= 0) continue;
    let t = payMonth(p); if (t < ms[0]) t = ms[0]; if (t > ms[ms.length - 1]) t = ms[ms.length - 1]; if (!(t in rem)) t = ms.find(m => m >= t) || ms[ms.length - 1];
    amt = put(t, amt);
    for (const m of ms) { if (amt <= 0) break; if (m < t) amt = put(m, amt); } // oldingi oylardagi qarz
    for (const m of ms) { if (amt <= 0) break; if (m > t) amt = put(m, amt); } // keyingi oylar
  }
  // to'lovdan tashqari kredit: balans + yechilgan oylar − to'lovlar (musbat bo'lsa)
  const charged = ms.filter(m => m <= (e.chargedMonth || '')).reduce((x, m) => x + fee[m], 0);
  let extra = Math.max(0, Number(student?.balance || 0) + charged - total);
  for (const m of ms) { if (extra <= 0) break; extra = put(m, extra); }
  const cells = {}; let run = 0;
  for (const m of months) { if (!(m in rem)) { cells[m] = null; continue; } run += rem[m]; cells[m] = { own: rem[m], paid: got[m], tot: run, fee: fee[m], disc: monthly - fee[m] }; }
  const due = ms.filter(m => m <= curM);
  return { months, cells, monthly, paid: Object.values(got).reduce((x, y) => x + y, 0), debt: due.reduce((x, m) => x + rem[m], 0), yearly: ms.reduce((x, m) => x + fee[m], 0), studyMonths: ms, rem, got, fee };
}
// Filiallar: asosiy markaz nomi (Sozlamalar) + navbardagi tugma orqali qo'shilgan filiallar
export const MAIN_BRANCH = 'Tashkent Topexpert Technikum';
export const branchList = () => { if (S.user?.branches) return S.user.branches.map(b => b.name); const st = (S.data.settings || [])[0] || {}; return [...new Set([st.center || MAIN_BRANCH, ...(st.branches || [])].map(x => String(x || '').trim()).filter(Boolean))]; };
export const teacherGroupIds = tid => { const s = new Set(S.data.groups.filter(g => g.teacherId === tid).map(g => g.id)); (S.data.classSubjects || []).forEach(x => { if (x.teacherId === tid || (x.split && x.teacherIdB === tid)) s.add(x.groupId); }); return s; };
// Semestrlar (Sozlamalar yoki standart) — dars jadvali bilan umumiy
const DEF_SEMS = [{ from: '2026-09-02', to: '2027-01-15' }, { from: '2027-01-26', to: '2027-06-30' }, { from: '2027-09-02', to: '2028-01-15' }, { from: '2028-01-26', to: '2028-06-30' }];
export const semesters = () => { const st = (S.data.settings || [])[0] || {}; return st.semesters && st.semesters.length === 4 ? st.semesters : DEF_SEMS; };
export const currentSem = (t = todayISO()) => Math.max(1, semesters().findIndex(s => t <= s.to) + 1);
// Guruh fanining haftalik darslari (para) — joriy semestr dars jadvalidan sanaladi. A/B bo'lsa { a, b }
export function subjectWeekly(x, sem = currentSem()) {
  const recs = (S.data.timetable || []).filter(r => !r.date && !r.cancel && r.groupId === x.groupId && r.courseId === x.courseId && (Number(r.sem) || 1) === sem);
  if (!x.split) return { n: recs.length };
  return { n: recs.filter(r => r.sub !== 'B').length, a: recs.filter(r => r.sub !== 'B').length, b: recs.filter(r => r.sub === 'B').length };
}
// Guruh to'lovlaridan o'qituvchi ulushi koeffitsienti (fan soatlari nisbati)
export const teacherWeight = (tid, gid) => { const cs = groupSubjects(gid); if (!cs.length) return by('groups', gid)?.teacherId === tid ? 1 : 0; const H = x => subjectWeekly(x).n || Number(x.hours) || 1; const tot = cs.reduce((t, x) => t + H(x), 0); const mine = cs.reduce((t, x) => t + (x.split ? H(x) * ((x.teacherId === tid ? 0.5 : 0) + (x.teacherIdB === tid ? 0.5 : 0)) : (x.teacherId === tid ? H(x) : 0)), 0); return mine / tot; };
// Fan A/B guruhga bo'linadigan bo'lsa — o'quvchi qaysi kichik guruhda ekani
export const subOf = (enr, courseId) => (enr.sub || {})[courseId] || '';
// Daraja bali (0-100) va chegara: ball >= chegara -> A (kuchli), aks holda B (boshlang'ich)
export const scoreOf = (enr, courseId) => { const v = (enr.score || {})[courseId]; return v === undefined || v === null || v === '' ? null : Number(v); };
export const thresholdOf = x => Number(x?.threshold) || 60;
export const levelOf = (score, thr) => score === null ? '' : (score >= thr ? 'A' : 'B');
// A/B fanlarda kichik guruhi yo'q o'quvchilarni BALIGA qarab joylaydi; bali yo'qlar "taqsimlanmagan" qoladi
export async function balanceSubgroups(gid, { force = false } = {}) {
  const subs = groupSubjects(gid).filter(x => x.split); if (!subs.length) return;
  const ens = S.data.enrollments.filter(e => e.groupId === gid);
  const patch = new Map();
  for (const x of subs) {
    for (const e of ens) {
      if (!force && subOf(e, x.courseId)) continue;
      const L = levelOf(scoreOf(e, x.courseId), thresholdOf(x));
      if (L && L !== subOf(e, x.courseId)) patch.set(e.id, { ...(patch.get(e.id) || e.sub || {}), [x.courseId]: L });
    }
  }
  for (const [id, sub] of patch) putLocal('enrollments', await api(`/api/enrollments/${id}`, 'PUT', { sub }));
  return patch.size;
}
export const groupStudents = gid => S.data.enrollments.filter(e => e.groupId === gid).map(e => ({ ...e, student: by('students', e.studentId) })).filter(e => e.student);
export const inRange = (d, from, to) => d && (!from || String(d).slice(0, 10) >= from) && (!to || String(d).slice(0, 10) <= to);
export function rangeFor(kind) {
  const t = todayISO();
  if (kind === 'today') return [t, t];
  if (kind === 'week') return [addDays(t, -6), t];
  const d = new Date(); return [new Date(d.getFullYear(), d.getMonth(), 2).toISOString().slice(0, 10).replace(/-\d\d$/, '-01'), t];
}
// O'quvchi statuslari (foydalanuvchi talabi, 2026-12-14): nom -> [matn rangi, fon]
export const STU_ST = { "O'qimoqda": ['#15803d', '#dcfce7'], "Akademik ta'til": ['#c2410c', '#ffedd5'], 'Boshqa': ['#475569', '#e2e8f0'], 'Sinov darsida': ['#0369a1', '#e0f2fe'], 'Chetlashgan': ['#b91c1c', '#fee2e2'], 'Akademik qarzdor': ['#7e22ce', '#f3e8ff'] };
// Akademik qarzdorlik — o'qishdagi (fan bo'yicha) qarz; moliyaviy balansga BOG'LIQ EMAS
export const isAcadDebt = s => !!(s && s.acadDebt && (s.acadDebt.courses || []).length);
export const stBadge = s => { const c = STU_ST[s] || STU_ST.Boshqa; return `<span class="badge" style="color:${c[0]};background:${c[1]};white-space:nowrap">● ${esc(s)}</span>`; };
// Guruhdagi holat (enrollment.status) nomlari
export const ENR_LABEL = { Aktiv: "O'qimoqda", Sinov: 'Sinov darsida', Muzlatilgan: "Akademik ta'til" };
// Status avtomatik aniqlanadi:
//  arxivda -> Chetlashgan; akademik ta'til buyrug'i bor -> Akademik ta'til;
//  guruhda aktiv -> O'qimoqda; faqat sinovda -> Sinov darsida; aks holda (yangi qo'shilgan) -> Boshqa
export function studentStatus(sid, rec) {
  const s = rec || by('students', sid);
  if (!s || s._archivedAt || s.archived) return 'Chetlashgan';
  if (s.leave && s.leave.orderNo) return "Akademik ta'til";
  const es = S.data.enrollments.filter(e => e.studentId === sid);
  if (es.some(e => e.status === 'Aktiv')) return "O'qimoqda";
  if (es.some(e => e.status === 'Sinov')) return 'Sinov darsida';
  if (es.some(e => e.status === 'Muzlatilgan')) return "Akademik ta'til";
  return 'Boshqa';
}
// ---- Davomat vaqti (Toshkent, UTC+5): o'qituvchi faqat bugungi davomatni 08:30–18:00 da belgilaydi;
// boshqa paytda — O'quv bo'limi ochib bergan (attUnlocks) sanalar uchun. Server ham xuddi shunday tekshiradi.
export const ATT_FROM = 8 * 60 + 30, ATT_TO = 18 * 60;
export const tashNow = () => { const d = new Date(Date.now() + 5 * 3600e3); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
export const tashMs = (date, min) => Date.parse(date + 'T00:00:00Z') - 5 * 3600e3 + min * 60e3; // Toshkent vaqtidagi sana+daqiqa → ms
export const canUnlockAtt = () => { const u = S.user; if (!u || u.isTeacher) return false; return (by('roles', u.roleId)?.permissions || []).includes('ceo') || by('workers', u.id)?.department === "O'quv bo'limi"; };
export const activeUnlocks = () => (S.data.attUnlocks || []).filter(x => Date.parse(x.until) > Date.now());
export const attUnlockFor = (date, groupId, tid = S.user?.id) => activeUnlocks().filter(x => x.from <= date && date <= x.to && (!x.teacherId || Number(x.teacherId) === tid) && (!x.groupId || Number(x.groupId) === groupId)).sort((a, b) => Date.parse(b.until) - Date.parse(a.until))[0];
// { ok, until (ms — qachongacha ochiq), unlock, reason: 'future'|'closed' }
export function attState(date, groupId) {
  const n = tashNow();
  if (date > n.date) return { ok: false, reason: 'future' };
  if (!S.user?.isTeacher) return { ok: true };
  const u = attUnlockFor(date, groupId); if (u) return { ok: true, until: Date.parse(u.until), unlock: u };
  if (date === n.date && n.min >= ATT_FROM && n.min < ATT_TO) return { ok: true, until: tashMs(n.date, ATT_TO) };
  return { ok: false, reason: 'closed' };
}
export const hms = ms => { const t = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (d ? d + ' kun ' : '') + [h, m, s].map(x => String(x).padStart(2, '0')).join(':'); };
// Dam olish / bayram: { name, date, to? } — date..to oralig'i (to bo'lmasa bir kun). Shu kunlari dars bo'lmaydi
// Dam olish: umumiy (groupId yo'q) yoki faqat bitta guruh uchun (groupId). gid berilmasa — faqat umumiylar
export const holidayOn = (date, gid = null) => (S.data.holidays || []).find(h => h.date && date >= h.date && date <= (h.to || h.date) && (!h.groupId || (gid != null && Number(h.groupId) === Number(gid))));
export function lessonDates(group, year, month, withHolidays = false) {
  const out = []; const days = group.days || []; const n = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= n; d++) { const dt = new Date(Date.UTC(year, month, d)); const iso = dt.toISOString().slice(0, 10); if (days.includes(DAYS_JS[dt.getUTCDay()]) && (withHolidays || !holidayOn(iso, group.id))) out.push(iso); }
  return out;
}
export function barChart(items, { max, color = 'var(--primary)', green } = {}) {
  const m = max || Math.max(1, ...items.map(i => i.value));
  return items.map((i, k) => `<div class="bar-row"><span class="muted">${k + 1}</span><span>${esc(i.label)}</span><div class="bar ${green ? 'green' : ''}"><i style="width:${Math.round(i.value / m * 100)}%"></i></div><b>${i.fmt ?? i.value}</b></div>`).join('') || '<div class="empty">Ma\'lumot yo\'q</div>';
}
export function spark(vals, color = '#10b981') {
  if (!vals.length) vals = [0, 0]; const mx = Math.max(1, ...vals), w = 100, h = 30;
  const pts = vals.map((v, i) => `${(i / Math.max(1, vals.length - 1)) * w},${h - 2 - (v / mx) * (h - 6)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="1.6" points="${pts}"/></svg>`;
}
// Shakllar (formHTML) Enter bosilganda sahifani qayta yuklamasin
document.addEventListener('submit', e => { if (e.target.matches?.('form[data-nosubmit]')) e.preventDefault(); });
