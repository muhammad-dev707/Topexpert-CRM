// «Izoh» tabi: guruh haqida izoh
import { useId, useState } from 'react';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Button } from '@/components/common/Button';
import { Field } from '@/components/common/form/controls';
import type { Rec } from '../../../lib/core';

export function GroupNoteTab({ group: g }: { group: Rec }) {
  const id = useId();
  const [text, setText] = useState(String(g.note || ''));
  const submit = async () => { await save('groups', { ...g, note: text }); toast('Saqlandi', 'ok'); };
  return (
    <>
      <Field label="Guruh haqida izoh" htmlFor={id}><textarea id={id} rows={6} className="w-full" value={text} onChange={e => setText(e.target.value)} /></Field>
      <Button variant="primary" className="mt-2" onClick={submit}>Saqlash</Button>
    </>
  );
}
