// Xizmatlar va obuna rejasi
import { save } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';
import { settingsRec } from '@/components/common/SettingsForm';

const PLANS: [name: string, price: string, about: string][] = [
  ["Boshlang'ich", '0', 'Talabalar 100 tagacha'],
  ['Standart', '299 000', 'Talabalar 500 tagacha + SMS'],
  ['Premium', '599 000', 'Cheksiz talaba + Student app'],
];

export function BillingPage() {
  const refresh = useRefresh();
  const plan = settingsRec().plan;
  const choose = async (n: string) => { await save('settings', { ...settingsRec(), plan: n }); refresh(); };
  return (
    <>
      <PageHead title="Xizmatlar va obuna rejasi" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(var(--spacing-panel),1fr))] gap-3.5">
        {PLANS.map(([n, p, d]) => (
          <Card key={n} className={plan === n ? 'border-2 border-primary' : ''}>
            <h3 className="m-0 text-h3 text-head">{n}</h3>
            <div className="my-2 text-price font-bold">{`${p} `}<small className="text-small text-muted">so'm/oy</small></div>
            <p className="text-muted">{d}</p>
            <Button variant={plan === n ? 'ok' : 'primary'} onClick={() => choose(n)}>{plan === n ? 'Joriy reja' : 'Tanlash'}</Button>
          </Card>
        ))}
      </div>
      <Card className="mt-3.5">
        <h3 className="m-0 text-h3 text-head">To'lovlar tarixi</h3>
        <div className="p-6.5 text-center text-muted">Hali to'lovlar yo'q</div>
      </Card>
    </>
  );
}
