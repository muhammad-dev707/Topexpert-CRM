// Kichik forma oynasi (eski modal + formHTML): maydonlar, «Saqlash» bosilganda onSubmit; xato bo'lsa — bildirishnoma
import { useEffect, useRef, useState } from 'react';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';

interface Opts {
  title: string;
  fields: FieldDef[];
  rec: Record<string, unknown>;
  onSubmit: (d: Record<string, any>) => Promise<unknown>;
}

function FormDialog({ opts, onClose }: { opts: Opts; onClose: () => void }) {
  const [values, setValues] = useState(() => initialValues(opts.fields, opts.rec));
  const body = useRef<HTMLDivElement>(null);
  // eski oyna kabi: ochilganda birinchi maydonga fokus
  useEffect(() => { body.current?.querySelector<HTMLElement>('input,select,textarea')?.focus(); }, []);
  return (
    <Modal title={opts.title} size="sm" onClose={onClose} onOk={() => opts.onSubmit(readValues(opts.fields, values))}>
      <div ref={body}><FormFields fields={opts.fields} values={values} onChange={setValues} /></div>
    </Modal>
  );
}

export const openFormDialog = (opts: Opts) => openDialog(close => <FormDialog opts={opts} onClose={close} />);
