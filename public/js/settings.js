import { S, esc, ico, money, som, fdate, by, nameOf, table, tableEvents, editModal, modal, formHTML, readForm, confirmBox, save, archive, toast, sum, todayISO, api, load } from './core.js';
import { crudPage } from './crud.js';
import { salaryCats, catName } from './payroll.js';
import { staffFields, staffPrefill, staffTransform, DEPARTMENTS } from './staff.js';
import { smsModal } from './lids.js';

const idx = { label: 'T/r', render: (r, i) => i };
const active = { label: 'Holati', render: r => `<span class="badge ${r.active === false ? '' : 'ok'}">${r.active === false ? 'Nofaol' : 'Faol'}</span>` };
const yn = v => v ? '<span class="badge ok">Ha</span>' : '<span class="badge">Yo\'q</span>';

// ---- Umumiy sozlamalar (yagona yozuv)
function singleForm(title, fields, intro = '') {
  return root => {
    const draw = () => {
      const rec = S.data.settings[0] || {};
      root.innerHTML = `<div class="page-head"><h2>${title}</h2></div><div class="card">${intro}${formHTML(fields, rec)}<div style="margin-top:16px"><button class="btn primary" id="sv">Saqlash</button></div></div>`;
      root.querySelector('#sv').onclick = async () => { try { const d = readForm(root, fields); await save('settings', { ...rec, ...d }); toast('Saqlandi', 'ok'); draw(); } catch (e) { toast(e.message, 'err'); } };
    };
    draw();
  };
}
export const general = singleForm('Markaz ma\'lumotlari', [
  { key: 'center', label: 'Markaz nomi', required: true }, { key: 'adminTg', label: 'Administrator telegram username' }, { key: 'youtube', label: 'YouTube' }, { key: 'phoneOp', label: 'Operator raqami' },
  { key: 'supportTg', label: 'Support Telegram username' }, { key: 'channel', label: 'Telegram kanal' }, { key: 'instagram', label: 'Instagram' },
  { key: 'region', label: 'Viloyat', type: 'select', options: ['Toshkent', 'Samarqand', 'Buxoro', 'Andijon', "Farg'ona", 'Namangan', 'Xorazm', 'Qashqadaryo', 'Surxondaryo', 'Jizzax', 'Sirdaryo', 'Navoiy', "Qoraqalpog'iston"] }, { key: 'district', label: 'Tuman' },
  { key: 'lat', label: 'Latitude (davomat uchun)' }, { key: 'lng', label: 'Longitude' },
]);
export const printSettings = singleForm('Chek sozlamasi', [{ key: 'printHeader', label: 'Chek sarlavhasi' }, { key: 'printFooter', label: 'Chek pastki yozuvi' }, { key: 'printWidth', label: 'Chek kengligi (mm)', type: 'number', default: 58 }, { key: 'printShowBalance', label: 'Balansni chekda ko\'rsatish', type: 'checkbox' }]);
export const studentApp = singleForm('Student app sozlamalari', [{ key: 'appName', label: 'Ilova nomi' }, { key: 'appColor', label: 'Asosiy rang', type: 'color' }, { key: 'appCoins', label: 'Tangalar bo\'limi yoqilgan', type: 'checkbox' }, { key: 'appShop', label: 'Do\'kon yoqilgan', type: 'checkbox' }, { key: 'appChat', label: 'Chat yoqilgan', type: 'checkbox' }, { key: 'appRating', label: 'Reyting ko\'rinsin', type: 'checkbox' }]);
export const botSettings = singleForm('Ota-ona bot sozlamalari', [
  { key: 'botToken', label: 'Telegram bot token', full: true }, { key: 'botWelcome', label: 'Xush kelibsiz xabari', type: 'textarea' }, { key: 'botMust', label: 'Kanal majburiy', type: 'checkbox' },
  { key: 'botGrade1', label: '1 baho uchun xabarnoma' }, { key: 'botGrade2', label: '2 baho uchun xabarnoma' }, { key: 'botGrade3', label: '3 baho uchun xabarnoma' }, { key: 'botGrade4', label: '4 baho uchun xabarnoma' }, { key: 'botGrade5', label: '5 baho uchun xabarnoma' },
  { key: 'botPresent', label: 'Davomat (Keldi) uchun xabarnoma' }, { key: 'botAbsent', label: 'Davomat (Kelmadi) uchun xabarnoma' },
]);
export const chatSettings = singleForm('Chat sozlamalari', [{ key: 'chatOn', label: 'Talaba–ustoz chati yoqilgan', type: 'checkbox' }, { key: 'chatFrom', label: 'Chat boshlanish vaqti', type: 'time' }, { key: 'chatTo', label: 'Chat tugash vaqti', type: 'time' }, { key: 'chatBan', label: 'Taqiqlangan so\'zlar', type: 'textarea' }]);

// ---- Lavozimlar
const PERMS = [['students', 'Talabalar bo\'limi'], ['groups', 'Guruhlar bo\'limi'], ['teachers', "O'qituvchilar bo'limi"], ['finance', 'Moliya bo\'limi'], ['lids', 'Lidlar bo\'limi'], ['reports', 'Hisobotlar bo\'limi'], ['settings', 'Sozlamalar bo\'limi'], ['archive', 'Arxiv bo\'limi'], ['salary', "Ish haqi hisob-kitobi (o'qituvchilar oyligi)"], ['ceo', "CEO — parollar, xodimlar, lavozimlar, sozlamalar, zaxira nusxa (faqat bosh rahbar)"]];
export const roles = crudPage({
  id: 'roles', col: 'roles', title: 'Lavozimlar ro\'yhati', addLabel: "Lavozim qo'shish", search: r => r.name, modalSize: 'lg',
  fields: [{ key: 'name', label: 'Lavozim nomi', required: true }, { key: 'department', label: "Bo'limi (xodim qo'shishda shu bo'lim tanlansa chiqadi)", type: 'select', options: DEPARTMENTS, placeholder: "Bo'limni tanlang" }, { key: 'permissions', label: 'Ruhsatlarni tanlash', type: 'multi', options: PERMS.map(([v, l]) => ({ value: v, label: l })) }],
  filters: [{ key: 'dept', label: "Bo'lim bo'yicha", options: DEPARTMENTS, test: (r, v) => r.department === v }],
  cols: [idx, { label: 'Lavozim', key: 'name', sort: r => r.name }, { label: "Bo'lim", render: r => esc(r.department || '—') }, { label: 'Ruhsatlar', render: r => (r.permissions || []).map(p => `<span class="tagc">${esc((PERMS.find(x => x[0] === p) || [, p])[1])}</span>`).join('') }],
});
// multi uchun qiymat satr bo'lib qoladi (readForm: options obyekt -> Number() ga urinadi)
export const workers = crudPage({
  id: 'workers', col: 'workers', title: 'Xodimlar', addLabel: "Xodim qo'shish", search: r => r.fullname + (r.phone || ''), modalSize: 'lg',
  fields: staffFields('worker'), prefill: r => staffPrefill(r, 'worker'), transform: staffTransform,
  filters: [{ key: 'dept', label: "Bo'lim bo'yicha", options: DEPARTMENTS, test: (r, v) => r.department === v }],
  cols: [idx, { label: 'Xodim', key: 'fullname', sort: r => r.fullname }, { label: "Bo'lim / lavozim", render: r => `${esc(r.position || nameOf('roles', r.roleId))}<br><small class="muted">${esc(r.department || '')}</small>` }, { label: 'Stavka', render: r => r.rate ? `${esc(r.rate)} <small class="muted">${esc(r.workForm || '')}</small>` : '—' }, { label: 'Telefon', render: r => `${esc(r.phone || '')}${r.phone2 ? `<br><small class="muted">${esc(r.phone2)}</small>` : ''}` }, { label: 'Ish haqi', render: r => `${money(r.salary)} <small class="muted">${esc(r.salaryType || '')}</small>` }, { label: 'Forma', render: r => r.hasPassword ? '<span class="badge ok">Kirish bor</span>' : '<span class="badge">—</span>' }],
});
export const rooms = crudPage({ id: 'rooms', col: 'rooms', title: 'Xonalar', addLabel: "Xona qo'shish", search: r => r.name, fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'capacity', label: "Xona sig'imi", type: 'number', required: true }],
  cols: [idx, { label: 'Nomi', key: 'name' }, { label: "Sig'im", key: 'capacity' }, { label: 'Dars jadvalida (haftalik)', render: r => { const n = (S.data.timetable || []).filter(t => !t.date && !t.to && t.roomId === r.id).length; return n ? `${n} ta dars` : '<span class="muted">—</span>'; } }] });
export const holidays = crudPage({ id: 'holidays', col: 'holidays', title: 'Bayram kunlari', addLabel: "Bayram kuni qo'shish", search: r => r.name,
  headExtra: () => '<span class="muted" style="font-size:12px">Eslatma: bayram kunlari dars jadvaliga kirmaydi</span>',
  fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'date', label: 'Sana', type: 'date', required: true }, { key: 'affectBalance', label: "Balansga ta'sir qilsinmi", type: 'checkbox' }],
  cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Sana', sort: r => r.date, render: r => fdate(r.date) }, { label: "Balansga ta'siri", render: r => yn(r.affectBalance) }] });
export const paymentTypes = crudPage({ id: 'pt', col: 'paymentTypes', title: "To'lov turlari", addLabel: "To'lov turi qo'shish", fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'type', label: 'Turi', type: 'select', options: ['Naqd', 'Naqdsiz'] }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }],
  cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Turi', key: 'type' }, active] });
export const reasons = crudPage({ id: 'reasons', title: 'Sabab sozlamalari',
  tabs: [
    { key: 'att', label: 'Davomat sabablari', col: 'reasons', rowFilter: r => r.kind === 'attendance', defaults: { kind: 'attendance', color: '#3b82f6' }, addLabel: 'Yangi sabab kiritish', fields: [{ key: 'name', label: 'Sabab', required: true }, { key: 'color', label: 'Rang', type: 'color' }, { key: 'affectBalance', label: "Talaba balansiga ta'sir qilsinmi?", type: 'checkbox' }, { key: 'limitTeacherShare', label: "O'qituvchi ulushini cheklash", type: 'checkbox' }], cols: [idx, { label: 'Sabab', key: 'name' }, { label: 'Rang', render: r => `<i class="dotc" style="background:${r.color}"></i>${r.color}` }, { label: "Balansga ta'sir", render: r => yn(r.affectBalance) }, { label: "Ustoz ulushini cheklash", render: r => yn(r.limitTeacherShare) }] },
    { key: 'lost', label: "Lidni yo'qotish sabablari", col: 'reasons', rowFilter: r => r.kind === 'lost', defaults: { kind: 'lost', color: '#8b5cf6' }, addLabel: 'Yangi sabab kiritish', fields: [{ key: 'name', label: 'Sabab', required: true }, { key: 'color', label: 'Rang', type: 'color' }], cols: [idx, { label: 'Sabab', key: 'name' }, { label: 'Rang', render: r => `<i class="dotc" style="background:${r.color}"></i>${r.color}` }] },
    { key: 'removal', label: 'Guruhdan chiqish sabablari', col: 'reasons', rowFilter: r => r.kind === 'removal', defaults: { kind: 'removal', color: '#10b981' }, addLabel: 'Yangi sabab kiritish', fields: [{ key: 'name', label: 'Sabab', required: true }, { key: 'color', label: 'Rang', type: 'color' }], cols: [idx, { label: 'Sabab', key: 'name' }, { label: 'Rang', render: r => `<i class="dotc" style="background:${r.color}"></i>${r.color}` }] },
  ] });
export const tags = crudPage({ id: 'tags', col: 'tags', title: 'Teglar', addLabel: "Teg qo'shish", search: r => r.name, fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'type', label: "Bo'limni tanlang", type: 'select', options: ['Talaba', 'Lid', "O'qituvchi"] }], cols: [idx, { label: 'Nomi', render: r => `<span class="tagc">${esc(r.name)}</span>` }, { label: 'Turi', key: 'type' }] });
export const discountCats = crudPage({ id: 'dc', col: 'discountCategories', title: 'Chegirma turlari', addLabel: "Chegirma kategoriyasi qo'shish", fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'amount', label: 'Summa', type: 'number', required: true }, { key: 'affectTeacher', label: "Chegirma o'qituvchi ulushiga ta'sir qiladimi?", type: 'checkbox' }],
  cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Summa', num: true, render: r => money(r.amount) }, { label: "O'qituvchi ulushiga ta'sir", render: r => yn(r.affectTeacher) }, { label: 'Sana', render: r => fdate(r._createdAt) }] });

// ---- O'quv bo'limi
export const courses = crudPage({ id: 'courses', col: 'courses', title: 'Fanlar', addLabel: "Fan qo'shish", search: r => r.name, fields: [{ key: 'name', label: 'Fan nomi', required: true }, { key: 'salaryCategory', label: "Fan turi (o'qituvchi ish haqi tarifi uchun)", type: 'select', get options() { return salaryCats(); }, placeholder: 'Fan turini tanlang' }, { key: 'modules', label: 'Modullar biriktirish', type: 'multi', ref: 'modules' }],
  cols: [idx, { label: 'Fan', key: 'name', sort: r => r.name }, { label: 'Fan turi (ish haqi)', render: r => r.salaryCategory ? `<span class="badge pri">${esc(catName(r.salaryCategory) || r.salaryCategory)}</span>` : '<span class="badge warn">belgilanmagan</span>', csv: r => catName(r.salaryCategory) }, { label: 'Guruhlar', num: true, render: r => new Set((S.data.classSubjects || []).filter(x => x.courseId === r.id).map(x => x.groupId)).size }, { label: "O'qituvchilar", render: r => [...new Set((S.data.classSubjects || []).filter(x => x.courseId === r.id).map(x => nameOf('teachers', x.teacherId, 'fullname')))].map(n => `<span class="tagc">${esc(n)}</span>`).join('') }, { label: 'Modullar', render: r => (r.modules || []).map(m => `<span class="tagc">${esc(nameOf('modules', m))}</span>`).join('') }] });
export const levelTest = crudPage({ id: 'lt', col: 'levelTests', title: 'Daraja testi', addLabel: "Yangi yo'nalish qo'shish", fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }], cols: [idx, { label: "Yo'nalish", key: 'name' }, { label: 'Havola', render: r => `<code>/test/${r.id}</code>` }, active] });
export const coins = crudPage({ id: 'coins', title: 'Baholash tizimi',
  tabs: [{ key: 'r', label: 'Sabablar', col: 'coinReasons', addLabel: 'Yangi sabab kiritish', fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'coins', label: 'Tangalar', type: 'number' }, { key: 'crystals', label: 'Kristall', type: 'number' }], cols: [{ label: 'Sabab', key: 'name' }, { label: 'Tangalar', key: 'coins' }, { label: 'Kristall', key: 'crystals' }] }] });
export const examTemplates = crudPage({ id: 'et', col: 'examTemplates', title: 'Imtihon shablonlar', addLabel: 'Imtihon shablon yaratish', fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'passScore', label: "O'tish bali", type: 'number' }, { key: 'coins', label: 'Tangalar', type: 'number' }, { key: 'totalScore', label: 'Umumiy bal', type: 'number' }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }],
  cols: [idx, { label: 'Nomi', key: 'name' }, active, { label: "O'tish bali", key: 'passScore' }, { label: 'Tangalar', key: 'coins' }, { label: 'Umumiy bal', key: 'totalScore' }] });
export const modulesPage = crudPage({ id: 'mod', col: 'modules', title: 'Modullar', addLabel: "Modul qo'shish", fields: [{ key: 'name', label: 'Modul nomi', required: true }, { key: 'categories', label: 'Kategoriyalar soni', type: 'number' }, { key: 'price', label: 'Marketdagi narxi', type: 'number' }], cols: [idx, { label: 'Modul nomi', key: 'name' }, { label: 'Kategoriyalar soni', key: 'categories' }, { label: 'Market narxi', render: r => r.price ? money(r.price) : '—' }] });
export const vocab = crudPage({ id: 'vocab', title: "Lug'atlar",
  tabs: [{ key: 'w', label: "So'zlar", col: 'vocab', addLabel: "Lug'at yaratish", fields: [{ key: 'uz', label: 'Uzbek', required: true }, { key: 'en', label: 'English' }, { key: 'ru', label: 'Russian' }, { key: 'section', label: "Bo'lim" }, { key: 'pos', label: 'Part Of Speech', type: 'select', options: ['noun', 'verb', 'adjective', 'adverb', 'other'] }], cols: [idx, { label: 'Uzbek', key: 'uz' }, { label: 'English', key: 'en' }, { label: 'Russian', key: 'ru' }, { label: "Bo'lim", key: 'section' }, { label: 'Part Of Speech', key: 'pos' }] },
    { key: 'c', label: 'Kategoriyalar', col: 'vocabCats', addLabel: 'Kategoriya yaratish', fields: [{ key: 'name', label: 'Ism', required: true }], cols: [idx, { label: 'Nomi', key: 'name' }] }] });
export const library = crudPage({ id: 'lib', col: 'books', title: 'Kutubxona', addLabel: 'Kitob yaratish', search: r => r.name, fields: [{ key: 'type', label: 'Turi', type: 'select', options: ['Kitob', 'Audio', 'Video'] }, { key: 'name', label: 'Nomi', required: true }, { key: 'note', label: 'Izoh', type: 'textarea' }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }], cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Turi', key: 'type' }, active, { label: 'Izoh', key: 'note' }] });

// ---- SMS
export function buySms(root) {
  const st = S.data.settings[0] || {};
  root.innerHTML = `<div class="page-head"><h2>SMS sotib olish</h2></div><div class="split"><div class="card"><h3>Hisobingizdagi SMS</h3><div style="font-size:30px;font-weight:700;margin:10px 0">${money(st.smsBalance || 0)}</div><dl class="kv"><dt>Narxi</dt><dd>250 so'm / SMS</dd></dl>
    <div class="fld" style="margin-top:12px"><label>Nechta SMS sotib olasiz?</label><input type="number" id="cnt" value="100" min="1"></div><p class="muted" id="tot">25 000 so'm</p><button class="btn primary" id="buy">Sotib olish (demo)</button></div>
    <div class="card"><h3>Smsda simvollarni ishlatish bo'yicha yo'riqnoma</h3>${table({ id: 'smsg', cols: [{ label: 'SMS uzunligi, uning qismlari', key: 'a' }, { label: 'Lotin harifida simvollar soni', key: 'b' }, { label: 'Kirill harifida simvollar soni', key: 'c' }], rows: [{ a: '1 SMS', b: '160', c: '70' }, { a: '2 SMS', b: '306', c: '134' }, { a: '3 SMS', b: '459', c: '201' }] })}</div></div>`;
  const c = root.querySelector('#cnt'); c.oninput = () => root.querySelector('#tot').textContent = money(c.value * 250) + " so'm";
  root.querySelector('#buy').onclick = async () => { await save('settings', { ...st, smsBalance: (st.smsBalance || 0) + Number(c.value) }); toast("SMS balansi to'ldirildi", 'ok'); buySms(root); };
}
export const smsTemplates = crudPage({ id: 'smst', col: 'smsTemplates', title: 'SMS shablonlar', addLabel: 'Shablon yaratish', search: r => r.name, fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'text', label: 'SMS', type: 'textarea', required: true }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }], cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Izoh', key: 'text' }, active] });
export const autoSms = crudPage({ id: 'asms', col: 'autoSms', title: 'Avto SMS', addLabel: "Yangi avto sms qo'shish", fields: [{ key: 'type', label: 'Turi', type: 'select', options: ["To'lov kuni", "Tug'ilgan kun", 'Dars eslatmasi', 'Qarzdorlik'] }, { key: 'sendDay', label: "Jo'natilish sanasi (oyning kuni)", type: 'number' }, { key: 'text', label: 'SMS xabarnoma', type: 'textarea', required: true }, { key: 'active', label: 'Faol', type: 'checkbox', default: true }], cols: [idx, { label: 'Turi', key: 'type' }, { label: 'Kun', key: 'sendDay' }, { label: 'Xabar', key: 'text' }, active] });

// ---- Formalar
const formCols = [idx, { label: 'Nomi', key: 'name' }, { label: 'Sarlavha', key: 'title' }];
const formFields = [{ key: 'name', label: 'Forma nomi', required: true }, { key: 'title', label: 'Sarlavha' }, { key: 'bg', label: 'Fon rangi', type: 'color' }, { key: 'thanks', label: 'Tasdiqlash matni', type: 'textarea' }, { key: 'thanks2', label: 'Tasdiqlash matniga qo\'shimcha' }, { key: 'tg', label: 'Telegram' }, { key: 'ig', label: 'Instagram' }, { key: 'yt', label: 'Youtube' }, { key: 'fb', label: 'Facebook' }];
const formPage = (id, title) => crudPage({ id, col: 'forms', title, addLabel: "Forma qo'shish", rowFilter: r => (r.kind || 'lid') === id, defaults: { kind: id }, fields: formFields, cols: formCols });
export const formsSimple = formPage('simple', 'Oddiy forma');
export const formsLid = formPage('lid', 'Lid formalar');
export const formsTeacher = formPage('teacher', "O'qituvchi formasi");
export const formsWorker = formPage('worker', 'Xodim formalari');
export const referral = crudPage({ id: 'ref', col: 'referrals', title: 'Referral formalar', addLabel: "Forma qo'shish", fields: [{ key: 'name', label: 'Forma nomi', required: true }, { key: 'title', label: 'Sarlavha' }, { key: 'bg', label: 'Fon rangi', type: 'color' }, { key: 'amount', label: 'Summa', type: 'number' }, { key: 'trialCoins', label: "Sinovga qo'shganlik uchun coins", type: 'number' }, { key: 'activeCoins', label: 'Activlashganlik uchun coins', type: 'number' }, { key: 'thanks', label: 'Tasdiqlash matni', type: 'textarea' }], cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Lidlar soni', key: 'leads' }, { label: 'Summa', render: r => money(r.amount) }, { label: 'Sinovga coins', key: 'trialCoins' }, { label: 'Activlashsa coins', key: 'activeCoins' }] });

// ---- Boshqa
export const news = crudPage({ id: 'news', title: 'Yangiliklar',
  tabs: [{ key: 'n', label: 'Hikoya / Banner', col: 'news', addLabel: "Hikoya / banner qo'shish", fields: [{ key: 'kind', label: 'Turi', type: 'select', options: ['Hikoya', 'Banner'] }, { key: 'name', label: 'Nomi', required: true }, { key: 'until', label: 'Qachongacha', type: 'date' }, { key: 'views', label: "Ko'rishlar", type: 'number', default: 0 }], cols: [idx, { label: 'Turi', key: 'kind' }, { label: 'Nomi', key: 'name' }, { label: 'Tugash vaqti', render: r => fdate(r.until) }, { label: "Ko'rishlar", key: 'views' }] },
    { key: 'r', label: 'Eslatmalar', col: 'studentNotes', addLabel: 'Yangi eslatma qo\'shish', fields: [{ key: 'studentId', label: 'Talabani tanlang', type: 'select', ref: 'students', refLabel: 'fullname' }, { key: 'note', label: 'Eslatma', type: 'textarea', required: true }], cols: [{ label: 'Kimga', render: r => esc(nameOf('students', r.studentId, 'fullname')) }, { label: 'Eslatma', key: 'note' }] }] });
export const events = crudPage({ id: 'events', col: 'events', title: 'Tadbirlar', addLabel: "Tadbir qo'shish", fields: [{ key: 'name', label: 'Nomi', required: true }, { key: 'date', label: 'Sana', type: 'date' }, { key: 'seats', label: "O'rinlar soni", type: 'number' }, { key: 'price', label: 'Narx', type: 'number' }, { key: 'about', label: 'Tadbir haqida', type: 'textarea' }], cols: [idx, { label: 'Nomi', key: 'name' }, { label: 'Sana', render: r => fdate(r.date) }, { label: "O'rinlar", key: 'seats' }, { label: 'Narx', render: r => money(r.price) }, { label: 'Tavsif', key: 'about' }] });
export const botReport = crudPage({ id: 'botr', col: 'workers', title: 'Hisobot bot — xodimlar', noAdd: true, noEdit: true, noDelete: true, cols: [idx, { label: 'Nomi', key: 'fullname' }, { label: 'Lavozimlar', render: r => esc(nameOf('roles', r.roleId)) }, { label: 'Telegram hisobot', render: r => `<label><input type="checkbox" data-bot="${r.id}" ${r.botReport ? 'checked' : ''}> Yoqilgan</label>` }], mount: root => root.querySelectorAll('[data-bot]').forEach(c => c.onchange = async () => { await save('workers', { ...by('workers', c.dataset.bot), botReport: c.checked }); toast('Saqlandi', 'ok'); }) });
export function botPermission(root) {
  const cols = [['income', 'Kirim'], ['expense', 'Chiqim'], ['debt', 'Qarzdorlik'], ['lids', 'Lidlar'], ['attendance', 'Davomat']];
  const st = S.data.settings[0] || {}; const cur = st.botView || {};
  root.innerHTML = `<div class="page-head"><h2>Bot ko'rishlari</h2></div><div class="card"><p class="muted">Hisobot botida qaysi ma'lumotlar ko'rinishini belgilang.</p><div class="fld"><div class="chk" style="flex-direction:column">${cols.map(([k, l]) => `<label><input type="checkbox" data-bv="${k}" ${cur[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div></div><button class="btn primary" id="sv" style="margin-top:12px">Saqlash</button></div>`;
  root.querySelector('#sv').onclick = async () => { const v = {}; root.querySelectorAll('[data-bv]').forEach(c => v[c.dataset.bv] = c.checked); await save('settings', { ...st, botView: v }); toast('Saqlandi', 'ok'); };
}
export function integration(root) {
  const items = [['Telegram bot', "Ota-onalarga baho va davomat xabarlari", 'msg'], ['SMS provayder', 'Eskiz.uz / Playmobile', 'mail'], ['Payme', "Onlayn to'lov", 'money'], ['Click', "Onlayn to'lov", 'money'], ['IP telefoniya', "Qo'ng'iroqlarni yozib olish", 'phone'], ['Google Sheets', 'Hisobotlarni eksport', 'list']];
  root.innerHTML = `<div class="page-head"><h2>Integratsiyalar</h2></div><div class="market">${items.map(([n, d, ic], i) => `<div class="card"><div class="kpi"><span class="ico" style="width:36px;height:36px">${ico(ic)}</span></div><h4>${n}</h4><p class="muted" style="margin:0 0 10px">${d}</p><button class="btn sm ${(S.data.settings[0]?.integr || {})[n] ? 'ok' : ''}" data-i="${n}">${(S.data.settings[0]?.integr || {})[n] ? 'Ulangan ✓' : 'Ulash'}</button></div>`).join('')}</div>`;
  root.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { const st = S.data.settings[0]; const cur = { ...(st.integr || st.integrations || {}) }; cur[b.dataset.i] = !cur[b.dataset.i]; await save('settings', { ...st, integr: cur, integrations: cur }); integration(root); });
}
export function billing(root) {
  const st = S.data.settings[0] || {};
  root.innerHTML = `<div class="page-head"><h2>Xizmatlar va obuna rejasi</h2></div><div class="panels" style="margin-top:0">${[['Boshlang\'ich', '0', 'Talabalar 100 tagacha'], ['Standart', '299 000', 'Talabalar 500 tagacha + SMS'], ['Premium', '599 000', 'Cheksiz talaba + Student app']].map(([n, p, d]) => `<div class="card" style="${st.plan === n ? 'border:2px solid var(--primary)' : ''}"><h3>${n}</h3><div style="font-size:26px;font-weight:700;margin:8px 0">${p} <small class="muted" style="font-size:12px">so'm/oy</small></div><p class="muted">${d}</p><button class="btn ${st.plan === n ? 'ok' : 'primary'}" data-plan="${n}">${st.plan === n ? 'Joriy reja' : 'Tanlash'}</button></div>`).join('')}</div><div class="card" style="margin-top:14px"><h3>To'lovlar tarixi</h3><div class="empty" style="color:var(--muted)">Hali to'lovlar yo'q</div></div>`;
  root.querySelectorAll('[data-plan]').forEach(b => b.onclick = async () => { await save('settings', { ...st, plan: b.dataset.plan }); billing(root); });
}
