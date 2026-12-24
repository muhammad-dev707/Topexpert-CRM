// Market: qo'shimcha modullarni yoqish / o'chirish (sozlamalarda saqlanadi)
import { money } from '@/utils/formatters';
import { save } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Icon } from '@/components/common/Icon';
import { PageHead } from '@/components/common/PageHead';
import { settingsRec } from '@/components/common/SettingsForm';

const ITEMS: [name: string, about: string, icon: string, price: number][] = [
  ['Zoom integratsiyasi', 'Onlayn darslar uchun Zoom xonalari', 'cal', 150000],
  ['Ota-ona boti', 'Telegram orqali baho/davomat xabarlari', 'msg', 100000],
  ['Talaba ilovasi', 'Mobil ilova: jadval, baho, tangalar', 'grad', 300000],
  ["Online to'lov", 'Payme va Click ulanishi', 'money', 0],
  ['IP telefoniya', "Qo'ng'iroqlarni CRM ga ulash", 'phone', 200000],
  ['Test platformasi', 'Onlayn testlar va imtihonlar', 'task', 120000],
  ['Kutubxona+', 'Audio va video materiallar', 'box', 90000],
  ['AI yordamchi', "Hisobotlar bo'yicha tavsiyalar", 'star', 250000],
];

export function MarketPage() {
  const refresh = useRefresh();
  const have = (settingsRec().market || {}) as Record<string, boolean>;
  const toggle = async (n: string) => {
    const st = settingsRec();
    const cur = { ...(st.market || {}) };
    cur[n] = !cur[n];
    await save('settings', { ...st, market: cur });
    refresh();
  };
  return (
    <>
      <PageHead title="Market" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-tile),1fr))] gap-3.5">
        {ITEMS.map(([n, d, ic, p]) => (
          <div key={n} className="rounded-card bg-card p-4 shadow-card">
            <span className="grid size-market-ico place-items-center rounded-stat bg-primary-l text-primary"><Icon name={ic} className="size-5 shrink-0 align-[-0.2em]" /></span>
            <h4 className="mx-0 mt-2 mb-1">{n}</h4>
            <p className="mx-0 mt-0 mb-3 text-muted">{d}</p>
            <div className="flex items-center justify-between">
              <b>{p ? money(p) + " so'm/oy" : 'Bepul'}</b>
              <Button size="sm" variant={have[n] ? 'ok' : 'primary'} onClick={() => toggle(n)}>{have[n] ? 'Yoqilgan ✓' : 'Yoqish'}</Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
