// «Eslatma» tabi: talaba haqida uzun eslatma
import { useId, useState } from 'react';
import { save, toast } from '@/shared/legacy';
import { Button } from '@/shared/ui/Button';
import { Field } from '@/shared/ui/form/controls';
import type { Rec } from '../../../../../lib/core';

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
