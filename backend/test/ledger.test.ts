// Moliya jadvali (bank listi) qatorlarini ajratish avtotestlari: node --test  (npm test)
'use strict';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount, parseDate, parseLedger, nameKey } from '../src/lib/gsheetLedger';

const H = ['Sana', 'Fakt', "To'lov mazmuni", 'Chiqim', 'Kirim', 'Turkum', 'Summa', 'FISH', 'Guruh'];

test('summa va sana yozilishlari', () => {
  assert.equal(parseAmount('1,000.00'), 1000);
  assert.equal(parseAmount('1 996 000,00'), 1996000);
  assert.equal(parseAmount('-'), 0);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseDate('02/09/2026'), '2026-09-02');
  assert.equal(nameKey("Rasulov Nodirjon Komiljon O‘G‘LI (qarzini to'lagan)"), 'RASULOV NODIRJON KOMILJON OGLI');
});

test("bank tushumi o'quvchilarga bo'lingan bo'lsa — faqat to'lovlar, daromad emas", () => {
  const L = parseLedger([H,
    ['02/09/2026', '02/09/2026', 'bank', '-', '3,500,000.00', 'Tushum', '2,500,000.00', 'A B', '103'],
    ['02/09/2026', '02/09/2026', '', '', '', 'Tushum', '1,000,000.00', 'C D', '103'],
    ['02/09/2026', '02/09/2026', 'payme', '-', '1,000.00', 'Tushum'],
  ]);
  assert.deepEqual(L.payments.map(p => [p.fio, p.amount]), [['A B', 2500000], ['C D', 1000000]]);
  assert.deepEqual(L.incomes.map(i => [i.category, i.amount]), [['Bank tushumi', 1000]]);
});

test('chiqim turkum bo\'yicha: ish haqi alohida, qolgani xarajat', () => {
  const L = parseLedger([H,
    ['03/09/2026', '03/09/2026', 'x', '5,000.00', '-', 'Bankxizmati'],
    ['03/09/2026', '03/09/2026', 'y', '100,000.00', '-', 'Ishhaqqi'],
    ['03/09/2026', '03/09/2026', 'z', '-', '24,000.00', 'Qarzkirim'],
  ]);
  assert.deepEqual(L.expenses.map(e => [e.category, e.amount]), [['Bank xizmati', 5000]]);
  assert.deepEqual(L.salaries.map(e => e.amount), [100000]);
  assert.deepEqual(L.incomes.map(e => [e.category, e.amount]), [['Qarz kirim', 24000]]);
});

test('kalitlar barqaror: bir xil jadval — bir xil kalitlar, takror qator — alohida kalit', () => {
  const rows = [H, ['04/09/2026', '04/09/2026', 'b', '-', '500.00', 'Tushum', '500.00', 'A B'], ['04/09/2026', '04/09/2026', 'b', '-', '500.00', 'Tushum', '500.00', 'A B']];
  const a = parseLedger(rows).payments.map(p => p.key), b = parseLedger(rows).payments.map(p => p.key);
  assert.deepEqual(a, b);
  assert.notEqual(a[0], a[1]);
});
