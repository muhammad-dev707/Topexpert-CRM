// Ko'chirildi: features/finance/contracts (shablon sahifasi — features/tech/settings/contract). Eski sahifalar shu yerdan oladi.
// contractsPanel — HTML satr (talaba sahifasi hali eski jadval bilan chiziladi).
import { esc, ico, nameOf, money, table, S } from './core.js';
import { discLabel } from '@/features/finance/contracts';
export { DISCOUNTS, discLabel, finalAmount, DEFAULT_TEMPLATE, PLACEHOLDERS, fillTemplate, printContract, contractModal, contractEditModal } from '@/features/finance/contracts';

const fd = iso => iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '';
// O'quvchi kartasidagi «Shartnomalar» paneli
export function contractsPanel(studentId) {
  const rows = (S.data.contracts || []).filter(c => c.studentId === studentId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return table({ id: 'sc', cols: [{ label: '№', render: c => `<b>${esc(c.number)}</b>` }, { label: 'Sana', render: c => fd(c.date) }, { label: 'Guruh', render: c => esc(nameOf('groups', c.groupId)) },
    { label: 'Asl summa', num: true, render: c => money(c.baseAmount) }, { label: 'Holati', render: c => `<span class="badge ${c.discount === 'grant' ? 'ok' : c.discount === '0' ? '' : 'warn'}">${esc(discLabel(c.discount))}</span>` },
    { label: 'Summa', num: true, render: c => `<b>${money(c.amount)}</b>` }, { label: '', render: c => `<button class="btn sm" data-cedit="${c.id}" title="Tahrirlash">${ico('edit')} Tahrirlash</button> <button class="btn sm" data-cprint="${c.id}">${ico('print')} Shartnoma</button>` }], rows, empty: "Shartnoma yo'q" });
}
