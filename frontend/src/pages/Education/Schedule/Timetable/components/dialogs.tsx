// Dars jadvali so'rov oynalari: ziddiyat, sabab, qaysi kunlarga, o'chirish, chop etish, tozalash
import { BUSY_T } from '../model';
import { dlg, MUTED } from './ui';

export const CLIST = 'mx-0 mt-1.5 mb-0 pl-4.5 text-field [&>li]:mb-0.75';

interface ConflictJ { conflicts?: { code?: string; message?: string }[]; error?: string }
export function conflictBox(j: ConflictJ) {
  const cs = j.conflicts || []; const kinds = [...new Set(cs.map(c => BUSY_T[c.code || '']).filter(Boolean))];
  const list = cs.length ? cs : [{ message: j.error }];
  return dlg({
    title: kinds.length ? kinds.join(', ') : 'Saqlanmadi', size: '',
    body: <>
      <p className="mx-0 mt-0 mb-2"><b>Dars saqlanmadi.</b> Bu vaqtda joy band, jadvalga ustma-ust dars qo'yilmaydi.</p>
      <ul className={CLIST}>{list.map((c, i) => <li key={i}>{'code' in c && c.code ? <b>{`${BUSY_T[c.code] || c.code}:`}</b> : null}{'code' in c && c.code ? ` ${c.message ?? ''}` : c.message}</li>)}</ul>
      <p className={`mx-0 mt-2 mb-0 ${MUTED}`}>Boshqa xona yoki vaqtni tanlang.</p>
    </>,
    buttons: [{ t: 'Tushunarli', v: 'ok', cls: 'primary' }],
  });
}

export function reasonBox(j: { error?: string; warnings?: { needReason?: boolean; message: string }[] }) {
  return dlg({
    title: 'Ogohlantirish — sabab kerak',
    body: <>
      <p className="mx-0 mt-0 mb-2">{j.error}</p>
      {(j.warnings || []).filter(w => !w.needReason).map((w, i) => <p key={i} className={`mx-0 mt-0 mb-1.5 ${MUTED}`}>{w.message}</p>)}
    </>,
    field: 'textarea', placeholder: 'Sababini yozing', required: true,
    buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'Sabab bilan saqlash', v: 'ok', cls: 'primary' }],
  });
}

export function scopeBox(label: string, days: string, only: { t: string; v: string }[]) {
  return dlg({
    title: "O'zgarish qaysi kunlarga?",
    body: <p className="m-0">{`${label} — ${days} kunlari o'tiladi.`}</p>,
    buttons: [{ t: 'Bekor qilish', v: '' }, ...only, { t: `Barcha kunlar (${days})`, v: 'all', cls: 'primary' }],
  });
}

export function deleteBox(text: string) {
  return dlg({ title: "Darsni o'chirish", body: <p className="m-0">{text}</p>, buttons: [{ t: 'Bekor qilish', v: '' }, { t: "O'chirish", v: 'ok', cls: 'danger' }] });
}

export function printBox() {
  return dlg({ title: 'Chop etish', body: <p className="m-0">Joriy ko'rinish (filtrlar bilan) albom holatda chop etiladi.</p>, buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'A4', v: 'A4', cls: 'primary' }, { t: 'A3', v: 'A3', cls: 'primary' }] });
}

export function resetBox(n: number) {
  return dlg({
    title: "Jadvalni to'liq tozalash",
    body: <>
      <p className="mx-0 mt-0 mb-2">{`${n} ta dars va LC-UP xonalari o'chiriladi. Bu amalni Ctrl+Z bilan qaytarib bo'lmaydi.`}</p>
      <p className="mx-0 mt-0 mb-1.5">Tasdiqlash uchun <b>TOZALASH</b> deb yozing:</p>
    </>,
    field: 'input', placeholder: 'TOZALASH', required: true,
    buttons: [{ t: 'Bekor qilish', v: '' }, { t: 'Tozalash', v: 'ok', cls: 'danger' }],
  });
}
