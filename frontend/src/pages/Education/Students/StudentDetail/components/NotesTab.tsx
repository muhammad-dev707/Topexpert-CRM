// «Eslatma» tabi: talaba haqida uzun eslatma
import { useId, useState } from 'react';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Button } from '@/components/common/Button';
import { Field } from '@/components/common/form/controls';
import type { Rec } from '../../../lib/core';

export function NotesTab({ student: s }: { student: Rec }) {
  const id = useId();
  const [text, setText] = useState(String(s.noteLong || ''));
  const submit = async () => { await save('students', { ...s, noteLong: text }); toast('Saqlandi', 'ok'); };
  return (
    <>
      <Field label="Eslatma" htmlFor={id}><textarea id={id} rows={6} className="w-full" value={text} onChange={e => setText(e.target.value)} /></Field>
      <Button variant="primary" className="mt-2" onClick={submit}>Saqlash</Button>
    </>
  );
}
