// Ko'chirildi: features/finance/payments, features/finance/discounts, features/study/groups/enrollment, features/study/coins.
// Eski sahifalar shu yerdan oladi; HTML satr qaytaradigan yordamchilar — hali eski jadvallar (talaba, guruh, moliya) uchun.
import { esc, money, nameOf, ico } from './core.js';
import { PERIODS, monthLabel, removeDiscount } from '@/features/finance/discounts';
export { payModal, revertPayment } from '@/features/finance/payments';
export { discountModal } from '@/features/finance/discounts';
export { addToGroupModal, removeFromGroup } from '@/features/study/groups/enrollment';
export { coinsModal } from '@/features/study/coins';

// Chegirmalar jadvali (talaba va guruh sahifalari uchun)
export const discountCols = ({ student = false } = {}) => [
  ...(student ? [{ label: 'Talaba', render: d => esc(nameOf('students', d.studentId, 'fullname')) }] : []),
  { label: 'Guruh', render: d => esc(nameOf('groups', d.groupId)) },
  { label: 'Tur', render: d => d.categoryId ? esc(nameOf('discountCategories', d.categoryId)) : '<span class="muted">—</span>' },
  { label: 'Chegirma', render: d => d.kind === 'percent' ? `<b>${d.value}%</b>` : d.kind === 'sum' ? `<b>${money(d.value)}</b> <small class="muted">/ oy</small>` : `<b>${money(d.amount)}</b> <small class="muted">bir martalik</small>` },
  { label: 'Muddat', render: d => d.period ? `${PERIODS[d.period]}<br><small class="muted">${monthLabel(d.from.slice(0, 7))}${d.to && d.to !== d.from ? ' — ' + monthLabel(d.to.slice(0, 7)) : ''}</small>` : `${d.from || '—'}${d.to ? ' — ' + d.to : ''}` },
  { label: 'Jami', num: true, render: d => `<b class="pos">${money(d.amount)}</b>` },
  { label: 'Izoh', render: d => esc(d.note || '') },
  { label: '', render: d => `<button class="btn sm" data-ddel="${d.id}" title="Chegirmani bekor qilish">${ico('trash')}</button>` },
];
export const bindDiscountDel = (root, after) => root.querySelectorAll('[data-ddel]').forEach(b => b.onclick = () => removeDiscount(Number(b.dataset.ddel), after));

export const statusBadge = s => `<span class="badge ${s === 'Aktiv' ? 'pri' : s === 'Sinov' ? 'info' : s === 'Muzlatilgan' ? 'warn' : ''}">${esc(s)}</span>`;
export const balHTML = b => `<span class="${b < 0 ? 'neg' : 'pos'}">${money(b)}</span>`;
