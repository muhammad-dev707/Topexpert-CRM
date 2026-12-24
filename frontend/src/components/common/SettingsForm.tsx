// Markaz sozlamalari (yagona yozuv: settings[0]) uchun forma sahifasi
import { useState, type ReactNode } from 'react';
import { save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Button } from './Button';
import { Card } from './Card';
import { FormFields } from './form/FormFields';
import { initialValues, readValues, type FieldDef } from './form/fields';
import { PageHead } from './PageHead';

export const settingsRec = (): Record<string, any> => (store.data.settings?.[0] as Record<string, any>) || {};

export function SettingsForm({ title, fields, intro }: { title: string; fields: FieldDef[]; intro?: ReactNode }) {
  const [values, setValues] = useState(() => initialValues(fields, settingsRec()));
  const submit = async () => {
    try {
      const d = readValues(fields, values);
      await save('settings', { ...settingsRec(), ...d });
      toast('Saqlandi', 'ok');
      setValues(initialValues(fields, settingsRec()));
    } catch (e) {
      toast((e as Error).message, 'err');
    }
  };
  return (
    <>
      <PageHead title={title} />
      <Card>
        {intro}
        <FormFields fields={fields} values={values} onChange={setValues} />
        <div className="mt-4"><Button variant="primary" onClick={submit}>Saqlash</Button></div>
      </Card>
    </>
  );
}

// Sahifa komponentini qisqa yozish uchun
export const settingsPage = (title: string, fields: FieldDef[]) => () => <SettingsForm title={title} fields={fields} />;
