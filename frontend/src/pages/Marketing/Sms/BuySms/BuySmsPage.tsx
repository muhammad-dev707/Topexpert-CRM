// SMS sotib olish (demo): balans va SMS uzunligi bo'yicha yo'riqnoma
import { useState } from 'react';
import { money } from '@/utils/formatters';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { controlClass } from '@/components/common/form/controls';
import { KeyValue } from '@/components/common/KeyValue';
import { PageHead } from '@/components/common/PageHead';
import { settingsRec } from '@/components/common/SettingsForm';

const PRICE = 250;
const GUIDE = [{ a: '1 SMS', b: '160', c: '70' }, { a: '2 SMS', b: '306', c: '134' }, { a: '3 SMS', b: '459', c: '201' }];

export function BuySmsPage() {
  const refresh = useRefresh();
  const [count, setCount] = useState('100');
  const balance = settingsRec().smsBalance || 0;
  const buy = async () => {
    const st = settingsRec();
    await save('settings', { ...st, smsBalance: (st.smsBalance || 0) + Number(count) });
    toast("SMS balansi to'ldirildi", 'ok');
    setCount('100');
    refresh();
  };
  return (
    <>
      <PageHead title="SMS sotib olish" />
      <div className="grid grid-cols-[var(--spacing-split)_1fr] items-start gap-4 max-wide:grid-cols-1 *:min-w-0">
        <Card>
          <h3 className="m-0 text-h3 text-head">Hisobingizdagi SMS</h3>
          <div className="my-2.5 text-hero font-bold">{money(balance)}</div>
          <KeyValue items={[{ label: 'Narxi', value: "250 so'm / SMS" }]} />
          <div className="mt-3">
            <label htmlFor="sms-count" className="mb-1 block text-field font-medium text-subtle">Nechta SMS sotib olasiz?</label>
            <input id="sms-count" type="number" min={1} className={`${controlClass} w-full`} value={count} onChange={e => setCount(e.target.value)} />
          </div>
          <p className="text-muted">{money(Number(count) * PRICE)} so'm</p>
          <Button variant="primary" onClick={buy}>Sotib olish (demo)</Button>
        </Card>
        <Card>
          <h3 className="m-0 text-h3 text-head">Smsda simvollarni ishlatish bo'yicha yo'riqnoma</h3>
          <DataTable
            id="smsg"
            rows={GUIDE}
            rowKey={r => r.a}
            cols={[
              { label: 'SMS uzunligi, uning qismlari', render: r => r.a },
              { label: 'Lotin harifida simvollar soni', render: r => r.b },
              { label: 'Kirill harifida simvollar soni', render: r => r.c },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
