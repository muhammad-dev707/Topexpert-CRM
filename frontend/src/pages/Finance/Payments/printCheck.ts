// To'lov cheki: yangi oynada chop etish
import { by, nameOf, store } from '@/services/store';
import { esc, fdate, money } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import type { Pay } from '../finance.types';

export function printCheck(id: number) {
  const p = by<Pay>('payments', id)!;
  const set = (store.data.settings?.[0] || {}) as { printHeader?: string; center?: string; printFooter?: string };
  const w = window.open('', '_blank', 'width=360,height=520');
  if (!w) return toast("Brauzer yangi oynani blokladi — bu sayt uchun pop-up'larga ruxsat bering", 'err');
  w.document.write(`<pre style="font:13px monospace;padding:12px">${esc(set.printHeader || set.center || '')}\n----------------------\nChek #${p.id}\nSana: ${fdate(p.date)}\nTalaba: ${esc(nameOf('students', p.studentId, 'fullname'))}\nGuruh: ${esc(nameOf('groups', p.groupId))}\nSumma: ${money(p.amount)} so'm\nUsul: ${esc(nameOf('paymentTypes', p.methodId))}\n----------------------\n${esc(set.printFooter || '')}</pre>`);
  w.document.close();
  w.print();
}
