// Shartnomalar: o'quvchi «Sinov darsida» dan «O'qimoqda» ga o'tganda (yoki guruhga to'g'ridan-to'g'ri «O'qimoqda» qo'shilganda)
// shartnoma raqami, summasi va chegirma holati so'raladi, shablondan shartnoma chiqariladi.
// contracts: { studentId, groupId, number, date, baseAmount, discount: '0'|'5'|..|'50'|'grant'|'manual', amount, note }
import { groupYearly, S, op, esc, ico, by, nameOf, modal, formHTML, readForm, save, toast, todayISO, money, table, tableEvents } from './core.js';

export const DISCOUNTS = [['0', "Chegirmasiz"], ['5', '5% chegirma'], ['10', '10% chegirma'], ['15', '15% chegirma'], ['20', '20% chegirma'], ['25', '25% chegirma'], ['50', '50% chegirma'], ['grant', 'Grant (bepul)'], ['manual', "Summani qo'lda yozish"]];
export const discLabel = v => (DISCOUNTS.find(d => d[0] === String(v)) || [, '—'])[1];
const SET = () => (S.data.settings || [])[0] || {};
const nOf = v => Number(String(v ?? '').replace(/\s/g, '')) || 0;
export const finalAmount = (base, disc, manual) => disc === 'grant' ? 0 : disc === 'manual' ? nOf(manual) : Math.round(nOf(base) * (1 - (Number(disc) || 0) / 100));
const fd = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';

export const DEFAULT_TEMPLATE = `<h2 style="text-align:center">TA'LIM XIZMATLARINI KO'RSATISH TO'G'RISIDA<br>SHARTNOMA № {raqam}</h2>
<p style="display:flex;justify-content:space-between"><span>Toshkent sh.</span><span>{sana}</span></p>
<p><b>{markaz}</b> (keyingi o'rinlarda «Ta'lim muassasasi») bir tomondan, va <b>{ota}</b> (keyingi o'rinlarda «Buyurtmachi») ikkinchi tomondan, o'quvchi <b>{fio}</b> (JSHSHIR: {jshshir}, hujjat: {passport}, tug'ilgan sana: {tugilgan}) manfaatlarini ko'zlab ushbu shartnomani tuzdilar.</p>
<h4>1. Shartnoma predmeti</h4>
<p>Ta'lim muassasasi o'quvchini <b>{yonalish}</b> yo'nalishi, <b>{guruh}</b> guruhida {boshlanish} dan {tugash} gacha o'qitadi.</p>
<h4>2. To'lov</h4>
<p>Ta'lim xizmati narxi: <b>{asl_summa}</b> so'm. Chegirma holati: <b>{chegirma}</b>. Shartnoma bo'yicha to'lanadigan summa: <b>{summa}</b> so'm.</p>
<h4>3. Tomonlar rekvizitlari</h4>
<table style="width:100%"><tr><td style="width:50%;vertical-align:top"><b>Ta'lim muassasasi:</b><br>{markaz}<br><br>_____________ (imzo)</td>
<td style="vertical-align:top"><b>Buyurtmachi:</b><br>{ota}<br>Tel: {ota_tel}<br><br>_____________ (imzo)</td></tr></table>`;
export const PLACEHOLDERS = [['{raqam}', 'Shartnoma raqami'], ['{sana}', 'Shartnoma sanasi'], ['{fio}', "O'quvchi F.I.O"], ['{jshshir}', 'JSHSHIR'], ['{passport}', 'Passport/metrika'], ['{tugilgan}', "Tug'ilgan sana"], ['{telefon}', "O'quvchi telefoni"], ['{ota}', 'Ota F.I.O'], ['{ota_tel}', 'Ota telefoni'], ['{ona}', 'Ona F.I.O'], ['{ona_tel}', 'Ona telefoni'], ['{guruh}', 'Guruh'], ['{yonalish}', "Yo'nalish"], ['{boshlanish}', "O'qish boshlanishi"], ['{tugash}', "O'qish tugashi"], ['{asl_summa}', 'Asl summa'], ['{chegirma}', 'Chegirma holati'], ['{summa}', 'Shartnoma summasi'], ['{markaz}', "Ta'lim muassasasi nomi"]];

export function fillTemplate(c) {
  const s = by('students', c.studentId) || {}; const g = by('groups', c.groupId) || {}; const d = by('directions', g.directionId) || {};
  const v = { raqam: c.number, sana: fd(c.date), fio: s.fullname, jshshir: s.pinfl, passport: s.passport, tugilgan: fd(s.birth), telefon: s.phone, ota: s.father || s.fullname, ota_tel: s.parentPhone, ona: s.mother, ona_tel: s.motherPhone,
    guruh: g.name, yonalish: d.name, boshlanish: fd(d.startDate || g.startDate), tugash: fd(d.endDate), asl_summa: money(c.baseAmount), chegirma: discLabel(c.discount), summa: money(c.amount), markaz: SET().center || '' };
  return (SET().contractTemplate || DEFAULT_TEMPLATE).replace(/\{([a-z_]+)\}/g, (m, k) => k in v ? esc(v[k] ?? '') : m);
}
export function printContract(c) {
  const w = window.open('', '_blank');
  if (!w) return toast("Brauzer yangi oynani blokladi — bu sayt uchun pop-up'larga ruxsat bering", 'err');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Shartnoma № ${esc(c.number)}</title><style>body{font-family:'Times New Roman',serif;font-size:14px;line-height:1.5;max-width:780px;margin:30px auto;padding:0 30px;color:#000}h2{font-size:16px}h4{margin:14px 0 4px}td{padding:4px}@media print{button{display:none}}</style></head><body><button data-print style="float:right;padding:8px 16px">🖨 Chop etish</button>${fillTemplate(c)}</body></html>`);
  w.document.close();
  w.document.querySelector('[data-print]')?.addEventListener('click', () => w.print());
}

// Shartnoma oynasi. onSave(contractData) — guruhga qo'shish/holatni o'zgartirishni bajaradi va id qaytaradi
export function contractModal({ studentId, groupId, onSave, title, after }) {
  const g = by('groups', groupId); const dir = by('directions', g?.directionId);
  const base = groupYearly(g); // shartnoma — yillik summa
  const F = [
    { key: 'number', label: 'Shartnoma raqami', required: true, placeholder: 'masalan 2026/125' },
    { key: 'date', label: 'Shartnoma sanasi', type: 'date', required: true },
    { key: 'baseAmount', label: "Yillik shartnoma summasi (qog'ozda yozilgani), so'm — oylik = yillik / 10", type: 'money', required: true },
    { key: 'discount', label: 'Holati (chegirma)', type: 'select', options: DISCOUNTS.map(([value, label]) => ({ value, label })), required: true },
    { key: 'manual', label: "Summa (qo'lda), so'm", type: 'money' },
    { key: 'note', label: 'Izoh', type: 'textarea', full: true },
  ];
  modal({ title: title || "O'qishga qabul — shartnoma", okText: 'Saqlash va shartnomani chiqarish',
    body: `<p class="muted" style="margin-top:0">${esc(nameOf('students', studentId, 'fullname'))} — ${esc(g?.name || '')}${dir ? ` (${esc(dir.name)})` : ''}. «O'qimoqda» holatiga o'tishi uchun shartnoma kerak.</p>` + formHTML(F, { date: todayISO(), baseAmount: base || '', discount: '0' }) + `<div class="card" style="margin-top:12px;padding:12px;background:#f0fdf4;border-color:#bbf7d0"><b>To'lanadigan summa: <span data-fin>—</span> so'm</b></div>`,
    onMount: ov => {
      const man = ov.querySelector('#f_manual').closest('.fld');
      const upd = () => { const disc = ov.querySelector('#f_discount').value; man.style.display = disc === 'manual' ? '' : 'none'; ov.querySelector('[data-fin]').textContent = money(finalAmount(ov.querySelector('#f_baseAmount').value, disc, ov.querySelector('#f_manual').value)); };
      ov.querySelectorAll('input,select').forEach(i => i.addEventListener('input', upd)); ov.querySelector('#f_discount').addEventListener('change', upd); upd();
    },
    onOk: async ov => {
      const d = readForm(ov, F); d.number = String(d.number).trim();
      if (S.data.contracts?.some(c => String(c.number).toLowerCase() === d.number.toLowerCase())) throw new Error('Bu raqamli shartnoma allaqachon bor');
      if (!(d.baseAmount > 0) && d.discount !== 'grant') throw new Error("Shartnoma summasini kiriting");
      if (d.discount === 'manual' && !(d.manual >= 0 && d.manual !== null)) throw new Error("Summani qo'lda yozing");
      const amount = finalAmount(d.baseAmount, d.discount, d.manual);
      const { manual, ...rest } = d;
      const c = { ...rest, studentId, groupId, amount };
      await onSave?.(c);
      const saved = await save('contracts', c);
      toast(`Shartnoma № ${d.number} saqlandi`, 'ok');
      printContract(saved);
      await after?.();
    } });
}

// O'quvchi kartasidagi «Shartnomalar» paneli
export function contractsPanel(studentId) {
  const rows = (S.data.contracts || []).filter(c => c.studentId === studentId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return table({ id: 'sc', cols: [{ label: '№', render: c => `<b>${esc(c.number)}</b>` }, { label: 'Sana', render: c => fd(c.date) }, { label: 'Guruh', render: c => esc(nameOf('groups', c.groupId)) },
    { label: 'Asl summa', num: true, render: c => money(c.baseAmount) }, { label: 'Holati', render: c => `<span class="badge ${c.discount === 'grant' ? 'ok' : c.discount === '0' ? '' : 'warn'}">${esc(discLabel(c.discount))}</span>` },
    { label: 'Summa', num: true, render: c => `<b>${money(c.amount)}</b>` }, { label: '', render: c => `<button class="btn sm" data-cedit="${c.id}" title="Tahrirlash">${ico('edit')} Tahrirlash</button> <button class="btn sm" data-cprint="${c.id}">${ico('print')} Shartnoma</button>` }], rows, empty: "Shartnoma yo'q" });
}
// Shartnomani tahrirlash: summa o'zgarsa oylik to'lov (yillik / 10) va yechilgan oylar bo'yicha balans serverda qayta hisoblanadi
export function contractEditModal(c, after) {
  const F = [
    { key: 'number', label: 'Shartnoma raqami', required: true },
    { key: 'date', label: 'Shartnoma sanasi', type: 'date', required: true },
    { key: 'baseAmount', label: "Yillik shartnoma summasi, so'm — oylik = yillik / 10", type: 'money', required: true },
    { key: 'discount', label: 'Holati (chegirma)', type: 'select', options: DISCOUNTS.map(([value, label]) => ({ value, label })), required: true },
    { key: 'manual', label: "Summa (qo'lda), so'm", type: 'money' },
    { key: 'note', label: 'Izoh', type: 'textarea', full: true },
  ];
  modal({ title: `Shartnoma № ${esc(c.number)} — tahrirlash`, okText: 'Saqlash',
    body: `<p class="muted" style="margin-top:0">${esc(nameOf('students', c.studentId, 'fullname'))} — ${esc(nameOf('groups', c.groupId))}</p>` + formHTML(F, { ...c, discount: String(c.discount ?? '0'), manual: c.discount === 'manual' ? c.amount : '' })
      + `<div class="card" style="margin-top:12px;padding:12px;background:#f0fdf4;border-color:#bbf7d0"><b>To'lanadigan summa: <span data-fin>—</span> so'm</b> <span class="muted">· oylik: <span data-mon>—</span></span><div class="muted" data-chg style="font-size:12.5px;margin-top:4px"></div></div>`,
    onMount: ov => {
      const man = ov.querySelector('#f_manual').closest('.fld');
      const upd = () => { const disc = ov.querySelector('#f_discount').value; man.style.display = disc === 'manual' ? '' : 'none'; const fin = finalAmount(ov.querySelector('#f_baseAmount').value, disc, ov.querySelector('#f_manual').value);
        ov.querySelector('[data-fin]').textContent = money(fin); ov.querySelector('[data-mon]').textContent = money(Math.round(fin / 10));
        ov.querySelector('[data-chg]').textContent = fin !== Number(c.amount) ? "Summa o'zgaradi: o'quvchining oylik to'lovi yangilanadi, allaqachon yechilgan oylar farqi balansga tuzatiladi." : ''; };
      ov.querySelectorAll('input,select').forEach(i => i.addEventListener('input', upd)); ov.querySelector('#f_discount').addEventListener('change', upd); upd();
    },
    onOk: async ov => {
      const d = readForm(ov, F);
      await op('editContract', { id: c.id, ...d, number: String(d.number).trim() });
      toast(`Shartnoma № ${d.number} saqlandi`, 'ok'); await after?.();
    } });
}

// Texnik bo'lim → Shartnoma shabloni
export function contractTemplatePage(root) {
  const draw = () => {
    const st = SET(); const tpl = st.contractTemplate || DEFAULT_TEMPLATE; const f = st.contractFile;
    const demo = { number: 'NAMUNA-1', date: todayISO(), studentId: S.data.students[0]?.id, groupId: S.data.groups[0]?.id, baseAmount: 12000000, discount: '10', amount: 10800000 };
    root.innerHTML = `<div class="page-head"><h2>Shartnoma shabloni</h2><div class="sp"></div><button class="btn" data-prev>${ico('eye')} Namuna ko'rish</button><button class="btn primary" data-save>Saqlash</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px">
      <div class="stack"><div class="card"><h4 style="margin-top:0">1. Shartnoma namunasini yuklash (rasm yoki PDF)</h4>
        <p class="muted" style="font-size:13px">Qog'ozdagi shartnomaning rasmi yoki PDF faylini yuklang. U shu yerda saqlanadi, shablon matni shunga qarab tuziladi.</p>
        <label class="file-picker">${ico('upload')}<span><b>Fayl tanlash</b><small>PDF, JPG yoki PNG</small></span><input type="file" accept="image/*,application/pdf" data-file style="display:none"></label>
        ${f ? `<div style="margin-top:10px"><b>${esc(f.name)}</b> <button class="btn sm" data-delfile style="color:var(--bad)">O'chirish</button><div style="margin-top:8px;border:1px solid var(--line);border-radius:8px;overflow:hidden">${f.type === 'application/pdf' ? `<embed src="${f.data}" type="application/pdf" style="width:100%;height:420px">` : `<img src="${f.data}" style="width:100%">`}</div></div>` : ''}</div>
        <div class="card"><h4 style="margin-top:0">O'zgaruvchilar</h4><p class="muted" style="font-size:12.5px">Matnda shu belgilar o'quvchi ma'lumoti bilan almashtiriladi:</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px">${PLACEHOLDERS.map(([k, l]) => `<span class="tagc" title="${esc(l)}" data-ins="${k}" style="cursor:pointer">${k} <small class="muted">${esc(l)}</small></span>`).join('')}</div></div></div>
      <div class="card"><h4 style="margin-top:0">2. Shartnoma matni (HTML)</h4><textarea data-tpl rows="26" style="width:100%;font-family:monospace;font-size:12.5px">${esc(tpl)}</textarea>
        <button class="btn sm" data-reset style="margin-top:8px">Standart matnga qaytarish</button></div></div>`;
    const ta = root.querySelector('[data-tpl]');
    root.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => { const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + b.dataset.ins + ta.value.slice(ta.selectionEnd); ta.focus(); });
    root.querySelector('[data-save]').onclick = async () => { await save('settings', { ...SET(), contractTemplate: ta.value }); toast('Shablon saqlandi', 'ok'); };
    root.querySelector('[data-reset]').onclick = () => { ta.value = DEFAULT_TEMPLATE; };
    root.querySelector('[data-prev]').onclick = () => { const old = SET().contractTemplate; SET().contractTemplate = ta.value; printContract(demo); SET().contractTemplate = old; };
    root.querySelector('[data-file]').onchange = e => { const file = e.target.files[0]; if (!file) return; if (file.size > 4e6) return toast('Fayl 4 MB dan katta bo\'lmasin', 'err');
      const r = new FileReader(); r.onload = async () => { await save('settings', { ...SET(), contractFile: { name: file.name, type: file.type, data: r.result } }); toast('Namuna yuklandi', 'ok'); draw(); }; r.readAsDataURL(file); };
    root.querySelector('[data-delfile]')?.addEventListener('click', async () => { await save('settings', { ...SET(), contractFile: null }); draw(); });
  };
  draw();
}
