// Maydonli oyna (eski modal({ body: formHTML(f), onOk: readForm(...) })): qiymatlar o'qilib onOk ga beriladi.
// Majburiy maydon bo'sh bo'lsa yoki onOk xato tashlasa — xabar bildirishnomada chiqadi, oyna ochiq qoladi.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, openDialog } from '../Modal';
import { FormFields } from './FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from './fields';

export interface FormModalOptions {
  title: ReactNode;
  fields: FieldDef[];
  rec?: Record<string, unknown>;
  size?: 'sm' | 'md' | 'lg';
  okText?: string;
  cancelText?: string;
  // forma oldidagi matn
  intro?: ReactNode;
  onOk: (d: Record<string, unknown>) => unknown | Promise<unknown>;
}

function FormModalView({ opts, onClose }: { opts: FormModalOptions; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() => initialValues(opts.fields, opts.rec));
  const body = useRef<HTMLDivElement>(null);
  // eski oyna kabi: ochilganda birinchi maydonga fokus
  useEffect(() => {
    body.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus();
  }, []);
  return (
    <Modal title={opts.title} size={opts.size} okText={opts.okText} cancelText={opts.cancelText} onClose={onClose} onOk={() => opts.onOk(readValues(opts.fields, values))}>
      <div ref={body}>
        {opts.intro}
        <FormFields fields={opts.fields} values={values} onChange={setValues} />
      </div>
    </Modal>
  );
}

export function formModal(opts: FormModalOptions) {
  openDialog(close => <FormModalView opts={opts} onClose={close} />);
}
