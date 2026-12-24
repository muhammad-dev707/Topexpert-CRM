// «Tariflar» tabi: fan turi va malaka bo'yicha tariflar, yangi tarif, narxni o'zgartirish (yangi versiya), faolsizlantirish
import { by, op, store } from '@/services/store';
import { money, todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Filters } from '@/components/common/form/controls';
import type { FieldDef } from '@/components/common/form/fields';
import { formModal } from '@/components/common/form/FormModal';
import { FORMULA, monthLabel, QUAL, salaryCats, type Tariff } from '../payroll.logic';

export function TariffPanel({ redraw }: { redraw: () => void }) {
  const list = ((store.data.salaryTariffs || []) as Tariff[])
    .slice()
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName) || String(a.qualification).localeCompare(String(b.qualification)) || b.from.localeCompare(a.from));
  const cm = todayISO().slice(0, 7);
  // Har bir (tur, malaka) uchun hozir amaldagi versiya
  const current = new Set<number>();
  const seen = new Set<string>();
  for (const t of list) { const k = t.category + '|' + t.qualification; if (t.active !== false && t.from <= cm && !seen.has(k)) { seen.add(k); current.add(t.id); } }
  const run = async (name: string, body: Record<string, unknown>) => { await op(name, body); toast('Saqlandi', 'ok'); redraw(); };

  const add = () => {
    const cats = salaryCats();
    const f: FieldDef[] = [
      { key: 'cat', label: 'Fan turi', type: 'select', options: [...cats, { value: '_new', label: '+ Yangi fan turi' }], required: true },
      { key: 'categoryName', label: 'Yangi fan turi nomi', dependsOn: 'cat', dependsValue: '_new' },
      { key: 'qualification', label: "Malaka darajasi (faqat malakaga bog'liq turlar uchun)", type: 'select', options: [{ value: '', label: "Malakaga bog'liq emas" }, ...Object.entries(QUAL).map(([value, label]) => ({ value, label }))] },
      { key: 'formula', label: 'Hisoblash formulasi', type: 'select', options: Object.entries(FORMULA).map(([value, label]) => ({ value, label })), required: true },
      { key: 'amount', label: "Tarif (so'm)", type: 'money', required: true },
      { key: 'from', label: 'Qaysi oydan kuchga kiradi', type: 'month', required: true },
    ];
    formModal({
      title: 'Yangi tarif', fields: f, rec: { from: cm, formula: 'per_student' },
      onOk: async d => {
        const isNew = d.cat === '_new';
        if (isNew && !String(d.categoryName || '').trim()) throw new Error('Yangi fan turi nomini yozing');
        await run('tariffSave', { category: isNew ? '' : d.cat, categoryName: isNew ? d.categoryName : cats.find(c => c.value === d.cat)?.label, qualification: d.qualification || '', formula: d.formula, amount: d.amount, from: d.from });
      },
    });
  };
  const edit = (id: number) => {
    const t = by<Tariff>('salaryTariffs', id)!;
    formModal({
      title: `${t.categoryName}${t.qualification ? ' — ' + QUAL[t.qualification] : ''}`,
      size: 'sm',
      intro: <p className="mt-0 text-muted">Hozirgi: <b>{money(t.amount)}</b>. Boshqa oy tanlansa — yangi versiya yaratiladi, oldingi oylar eski narxda qoladi.</p>,
      fields: [{ key: 'amount', label: "Yangi tarif (so'm)", type: 'money', required: true }, { key: 'from', label: 'Qaysi oydan kuchga kiradi', type: 'month', required: true }],
      rec: { amount: t.amount, from: t.from <= cm ? cm : t.from },
      onOk: async d => { await run('tariffSave', { id: t.id, amount: d.amount, from: d.from }); },
    });
  };
  const toggle = (id: number) => { const t = by<Tariff>('salaryTariffs', id)!; run('tariffToggle', { id: t.id, active: t.active === false }).catch(e => toast(e.message, 'err')); };

  const cols: Column<Tariff>[] = [
    { label: 'Fan turi', render: r => <b>{r.categoryName}</b> },
    { label: 'Malaka darajasi', render: r => QUAL[r.qualification] || '—' },
    { label: 'Formula', render: r => FORMULA[r.formula] || '' },
    { label: 'Tarif', num: true, render: r => <b>{money(r.amount)}</b> },
    { label: 'Kuchga kirish', render: r => (r.from <= '2000-12' ? 'boshidan' : monthLabel(r.from)) },
    {
      label: 'Holat',
      render: r => r.active === false ? <Badge tone="bad">Faol emas</Badge> : current.has(r.id) ? <Badge tone="ok">Amalda</Badge> : r.from > cm ? <Badge tone="info">Kelajakda</Badge> : <Badge>Eski versiya</Badge>,
    },
    {
      label: '',
      render: r => (
        <span className="whitespace-nowrap">
          <Button size="sm" onClick={() => edit(r.id)}>Narxni o'zgartirish</Button>{' '}
          <Button size="sm" onClick={() => toggle(r.id)}>{r.active === false ? 'Faollashtirish' : 'Faolsizlantirish'}</Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <Filters>
        <span className="text-muted">Tarif o'zgartirilsa — yangi narx tanlangan oydan kuchga kiradi. Tasdiqlangan oylar o'zgarmaydi.</span>
        <span className="flex-1"></span>
        <Button variant="primary" icon="plus" onClick={add}>Yangi tarif</Button>
      </Filters>
      <DataTable id="tariffs" perPage={50} rows={list} cols={cols} rowKey={r => r.id} />
    </>
  );
}
