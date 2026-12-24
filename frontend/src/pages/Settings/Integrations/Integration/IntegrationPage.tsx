// Integratsiyalar: Telegram, SMS, to'lov tizimlari va boshqalarni ulash
import { save } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { IconBox } from '@/components/common/IconBox';
import { PageHead } from '@/components/common/PageHead';
import { settingsRec } from '@/components/common/SettingsForm';

const ITEMS: [name: string, about: string, icon: string][] = [
  ['Telegram bot', 'Ota-onalarga baho va davomat xabarlari', 'msg'],
  ['SMS provayder', 'Eskiz.uz / Playmobile', 'mail'],
  ['Payme', "Onlayn to'lov", 'money'],
  ['Click', "Onlayn to'lov", 'money'],
  ['IP telefoniya', "Qo'ng'iroqlarni yozib olish", 'phone'],
  ['Google Sheets', 'Hisobotlarni eksport', 'list'],
];

export function IntegrationPage() {
  const refresh = useRefresh();
  const on = (n: string) => !!(settingsRec().integr || {})[n];
  const toggle = async (n: string) => {
    const st = settingsRec();
    const cur = { ...(st.integr || st.integrations || {}) };
    cur[n] = !cur[n];
    await save('settings', { ...st, integr: cur, integrations: cur });
    refresh();
  };
  return (
    <>
      <PageHead title="Integratsiyalar" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-tile),1fr))] gap-3.5">
        {ITEMS.map(([n, d, ic]) => (
          <Card key={n}>
            <div className="p-3.5"><IconBox name={ic} large /></div>
            <h4 className="mx-0 mt-2 mb-1 text-head">{n}</h4>
            <p className="mx-0 mt-0 mb-2.5 text-muted">{d}</p>
            <Button size="sm" variant={on(n) ? 'ok' : 'default'} onClick={() => toggle(n)}>{on(n) ? 'Ulangan ✓' : 'Ulash'}</Button>
          </Card>
        ))}
      </div>
    </>
  );
}
