// Payme / Click to'lovlar: tizimlar bo'yicha yig'indi va davr bo'yicha to'lovlar ro'yhati
import { useState } from 'react';
import { addDays, fdate, inRange, money, som, todayISO } from '@/utils/formatters';
import { nameOf, store } from '@/services/store';
import { exportCsv, sum, type CsvColumn } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { PageHead } from '@/components/common/PageHead';
import { KpiCard, KpiGrid } from '../components/Kpi';
import { byDateDesc, list, ONLINE } from '../finance.logic';
import type { Pay, PayMethod } from '../finance.types';

const TABLE_ID = 'onl';
type Col = Column<Pay> & CsvColumn<Pay>;

const settings = () => (store.data.settings?.[0] || {}) as { integrations?: Record<string, { merchantId?: string }>; integr?: Record<string, { merchantId?: string }> };

export function OnlinePayments() {
  const [st, setSt] = useState({ from: addDays(todayISO(), -30), to: todayISO(), prov: '' });
  const types = list<PayMethod>('paymentTypes').filter(m => ONLINE.test(m.name));
  let rows = list<Pay>('payments').filter(p => types.some(t => t.id === p.methodId) && inRange(p.date, st.from, st.to));
  if (st.prov) rows = rows.filter(p => String(p.methodId) === st.prov);
  rows.sort(byDateDesc);
  const integ = settings().integrations || settings().integr || {};
  const student = (r: Pay) => nameOf('students', r.studentId, 'fullname');

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i, csv: (_, i) => i },
    { label: 'Sana', sort: r => r.date as string, render: r => fdate(r.date), csv: r => fdate(r.date) },
    { label: 'Talaba', render: r => <a href={`#/students/${r.studentId}`}>{student(r)}</a>, csv: student },
    { label: 'Guruh', render: r => nameOf('groups', r.groupId), csv: r => nameOf('groups', r.groupId) },
    { label: 'Tizim', render: r => <Badge tone="pri">{nameOf('paymentTypes', r.methodId)}</Badge>, csv: r => nameOf('paymentTypes', r.methodId) },
    { label: 'Summa', num: true, sort: r => r.amount, render: r => <b>{money(r.amount)}</b>, csv: r => r.amount },
    { label: 'Tranzaksiya ID', render: r => r.transactionId || '—', csv: r => r.transactionId || '' },
    { label: 'Holat', render: r => <Badge tone="ok">{r.status || "To'langan"}</Badge>, csv: r => r.status || "To'langan" },
  ];
  const set = (k: 'from' | 'to' | 'prov', v: string) => { setSt({ ...st, [k]: v }); resetTablePage(TABLE_ID); };

  return (
    <>
      <PageHead title="Payme / Click to'lovlar">
        <Button icon="download" onClick={() => exportCsv('payme_click', cols, rows)}>Eksport</Button>
      </PageHead>
      <KpiGrid className="mb-3.5">
        {types.map(t => {
          const r = rows.filter(p => p.methodId === t.id);
          const on = !!(integ[t.name.toLowerCase()] || {}).merchantId;
          return (
            <KpiCard
              key={t.id}
              title={<>{`${t.name} `}<Badge tone={on ? 'ok' : 'warn'} className="ml-auto">{on ? 'Ulangan' : 'Ulanmagan'}</Badge></>}
              value={som(sum(r, p => p.amount))}
              sub={`${r.length} ta to'lov`}
              accent={/payme/i.test(t.name) ? 'border-l-fin-payme' : 'border-l-fin-click'}
            />
          );
        })}
        <KpiCard title="Jami onlayn" value={som(sum(rows, p => p.amount))} sub={`${rows.length} ta to'lov`} accent="border-l-fin-in" />
      </KpiGrid>
      <Card className="mb-3.5 bg-fin-note text-body">
        ℹ️ Hozir bu yerda Payme/Click usuli tanlab <b>qo'lda kiritilgan</b> to'lovlar ko'rinadi. Avtomatik tushishi uchun Payme va Click'dan merchant ID va maxfiy kalit olinib, server ulanishi kerak (TZ, 3-bosqich).
      </Card>
      <Card>
        <Filters>
          <TextInput type="date" className="min-w-filter" value={st.from} onChange={e => set('from', e.target.value)} />
          <TextInput type="date" className="min-w-filter" value={st.to} onChange={e => set('to', e.target.value)} />
          <Select className="min-w-filter" placeholder="Barcha tizimlar" options={types.map(t => ({ value: t.id, label: t.name }))} value={st.prov} onChange={e => set('prov', e.target.value)} />
        </Filters>
        <DataTable id={TABLE_ID} cols={cols} rows={rows} perPage={25} empty="Bu davrda Payme/Click to'lovi yo'q" rowKey={r => r.id} />
      </Card>
    </>
  );
}
