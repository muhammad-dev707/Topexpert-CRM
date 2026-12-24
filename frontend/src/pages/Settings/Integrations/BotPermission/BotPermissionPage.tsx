// Hisobot botida qaysi ma'lumotlar ko'rinishi
import { useState } from 'react';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';
import { settingsRec } from '@/components/common/SettingsForm';

const ITEMS = [['income', 'Kirim'], ['expense', 'Chiqim'], ['debt', 'Qarzdorlik'], ['lids', 'Lidlar'], ['attendance', 'Davomat']] as const;

export function BotPermissionPage() {
  const [view, setView] = useState<Record<string, boolean>>(() => ({ ...(settingsRec().botView || {}) }));
  const submit = async () => {
    const v: Record<string, boolean> = {};
    for (const [k] of ITEMS) v[k] = !!view[k];
    await save('settings', { ...settingsRec(), botView: v });
    toast('Saqlandi', 'ok');
  };
  return (
    <>
      <PageHead title="Bot ko'rishlari" />
      <Card>
        <p className="text-muted">Hisobot botida qaysi ma'lumotlar ko'rinishini belgilang.</p>
        <div className="flex flex-col gap-x-3.5 gap-y-1.5">
          {ITEMS.map(([k, l]) => (
            <label key={k} className="m-0 flex items-center gap-1.5 text-field text-subtle">
              <input type="checkbox" checked={!!view[k]} onChange={e => setView({ ...view, [k]: e.target.checked })} /> {l}
            </label>
          ))}
        </div>
        <Button variant="primary" className="mt-3" onClick={submit}>Saqlash</Button>
      </Card>
    </>
  );
}
