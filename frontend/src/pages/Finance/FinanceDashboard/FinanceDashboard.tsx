// Moliya dashboard: moliyadagi hamma ishlar bir joyda (davr bo'yicha kirim, chiqim, qarz, kassa, grafiklar)
import { useState, type ChangeEvent } from 'react';
import { fdate, inRange, money, som, todayISO } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { sum } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { TextInput } from '@/components/common/form/controls';
import { PageHead } from '@/components/common/PageHead';
import { KpiCard, KpiGrid } from '../components/Kpi';
import { byDateDesc, kassaBalances, list, monthStart, ONLINE } from '../finance.logic';
import type { Bonus, Expense, Money, Pay, Student } from '../finance.types';
import { BarList } from './components/BarList';
import { ListCard, listRow } from './components/ListCard';
import { MonthChart } from './components/MonthChart';

export function FinanceDashboard() {
  const [st, setSt] = useState({ from: monthStart(), to: todayISO() });
  const R = <T extends Money>(a: T[]) => a.filter(x => inRange(x.date, st.from, st.to));
  const payments = list<Pay>('payments'), expenses = list<Expense>('expenses'), salaries = list<Money>('salaries'), incomes = list<Money>('incomes');
  const pay = R(payments), exp = R(expenses), sal = R(salaries), inc = R(incomes), bon = R(list<Bonus>('bonuses'));
  const kirim = sum(pay, p => p.amount) + sum(inc, p => p.amount);
  const chiqim = sum(exp, p => p.amount) + sum(sal, p => p.amount);
  const debt = list<Student>('students').filter(s => Number(s.balance) < 0);
  const online = pay.filter(p => ONLINE.test(nameOf('paymentTypes', p.methodId)));
  const bal = kassaBalances();

  // oxirgi 6 oy: kirim / chiqim (eski hisob bilan bir xil: mahalliy vaqtdagi oy boshi ISO ko'rinishida)
  const now = new Date();
  const months = [...Array(6)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1).toISOString().slice(0, 7));
  const inMonth = <T extends Money>(a: T[], m: string) => sum(a.filter(p => String(p.date).startsWith(m)), p => p.amount);
  const bars = months.map(m => ({ month: m, in: inMonth(payments, m) + inMonth(incomes, m), out: inMonth(expenses, m) + inMonth(salaries, m) }));

  const byCat: Record<string, number> = {};
  exp.forEach(e => { const k = nameOf('expenseCategories', e.categoryId); byCat[k] = (byCat[k] || 0) + Number(e.amount || 0); });
  const catItems = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value, fmt: money(value) }));
  const lastPays = payments.slice().sort(byDateDesc).slice(0, 8);
  const topDebt = debt.slice().sort((a, b) => a.balance - b.balance).slice(0, 8);

  const setF = (k: 'from' | 'to') => (e: ChangeEvent<HTMLInputElement>) => setSt({ ...st, [k]: e.target.value });

  return (
    <>
      <PageHead title="Moliya — Dashboard">
        <div className="m-0 flex flex-wrap items-center gap-2">
          <TextInput type="date" className="min-w-filter" value={st.from} onChange={setF('from')} />
          <TextInput type="date" className="min-w-filter" value={st.to} onChange={setF('to')} />
        </div>
      </PageHead>
      <KpiGrid className="mb-3.5">
        <KpiCard title="To'lovlar (kirim)" value={som(sum(pay, p => p.amount))} sub={`${pay.length} ta to'lov`} accent="border-l-fin-in" href="/finance/payments" />
        <KpiCard title="Xarajatlar" value={som(sum(exp, p => p.amount))} sub={`${exp.length} ta xarajat`} accent="border-l-fin-out" href="/finance/expenses" />
        <KpiCard title="Ish haqi" value={som(sum(sal, p => p.amount))} sub={`${sal.length} ta to'lov`} accent="border-l-fin-salary" href="/finance/salaries" />
        <KpiCard title="Sof foyda" value={<span className={kirim - chiqim < 0 ? 'text-bad' : 'text-ok'}>{som(kirim - chiqim)}</span>} sub="kirim − (xarajat + ish haqi)" accent="border-l-primary" />
        <KpiCard title="Qarzdorlik" value={<span className="text-bad">{som(-sum(debt, s => s.balance))}</span>} sub={`${debt.length} ta qarzdor`} accent="border-l-bad" href="/finance/debtors" />
        <KpiCard title="Payme / Click" value={som(sum(online, p => p.amount))} sub={`${online.length} ta onlayn to'lov`} accent="border-l-fin-online" href="/finance/online" />
        <KpiCard
          title="Bonus / jarima"
          value={som(sum(bon, b => b.amount))}
          sub={`${bon.filter(b => b.amount > 0).length} bonus · ${bon.filter(b => b.amount < 0).length} jarima`}
          accent="border-l-fin-bonus"
          href="/finance/bonus"
        />
        <KpiCard title="Kassa qoldig'i" value={som(sum(bal, b => b.in - b.out))} sub={bal.map(b => `${b.m.name}: ${money(b.in - b.out)}`).join(' · ')} accent="border-l-hint" href="/finance/kassa" />
      </KpiGrid>
      <div className="mb-3.5 grid grid-cols-[3fr_2fr] gap-3.5 max-fin-narrow:grid-cols-1">
        <Card>
          <h4 className="m-0">Oxirgi 6 oy: kirim va chiqim</h4>
          <MonthChart months={bars} />
        </Card>
        <Card>
          <h4 className="mx-0 mt-0 mb-2">Xarajatlar turlari bo'yicha</h4>
          <BarList items={catItems} />
        </Card>
      </div>
      <div className="grid grid-cols-2 gap-3.5 max-fin-narrow:grid-cols-1">
        <ListCard title="Oxirgi to'lovlar" href="#/finance/payments" empty="To'lov yo'q">
          {lastPays.map(p => (
            <div key={p.id} className={listRow}>
              <span>
                {`${fdate(p.date)} · `}
                <a href={`#/students/${p.studentId}`}>{nameOf('students', p.studentId, 'fullname')}</a>{' '}
                <Badge>{nameOf('paymentTypes', p.methodId)}</Badge>
              </span>
              <b className="text-ok">{money(p.amount)}</b>
            </div>
          ))}
        </ListCard>
        <ListCard title="Eng katta qarzdorlar" href="#/finance/debtors" empty="Qarzdor yo'q">
          {topDebt.map(s => (
            <div key={s.id} className={listRow}>
              <a href={`#/students/${s.id}`}>{s.fullname}</a>
              <b className="text-bad">{money(s.balance)}</b>
            </div>
          ))}
        </ListCard>
      </div>
    </>
  );
}
