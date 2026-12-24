// Maydonlar ro'yxatidan oddiy forma oynasi (eski modal + formHTML + readForm): ochilganda birinchi maydonga fokus,
// «Saqlash» bosilganda qiymatlar o'qiladi (xato bo'lsa — eski matn bilan bildirishnoma).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';

export interface FormModalOptions {
  title: string;
  size?: 'sm' | 'md' | 'lg';
  okText?: string;
  fields: FieldDef[];
  rec?: Record<string, unknown>;
  intro?: ReactNode;
  // false qaytarsa — oyna ochiq qoladi
  onOk: (d: Record<string, any>) => unknown;
  // qiymat o'zgarganda (bog'liq maydonlar uchun) — yangi qiymatlarni qaytaradi
  onChange?: (next: FormValues, prev: FormValues) => FormValues;
  children?: (values: FormValues, set: (v: FormValues) => void) => ReactNode;
}

// Oyna ochilganda birinchi maydonga fokus (eski modal() kabi)
export function useFirstFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.closest('[role=dialog]')?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus(); }, []);
  return ref;
}

function FormModalView({ o, onClose }: { o: FormModalOptions; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() => initialValues(o.fields, o.rec));
  const ref = useFirstFocus<HTMLDivElement>();
  const change = (next: FormValues) => setValues(o.onChange ? o.onChange(next, values) : next);
  return (
    <Modal title={o.title} size={o.size} okText={o.okText} onClose={onClose} onOk={() => o.onOk(readValues(o.fields, values))}>
      <div ref={ref} className="contents">
        {o.intro}
        <FormFields fields={o.fields} values={values} onChange={change} />
        {o.children?.(values, change)}
      </div>
    </Modal>
  );
}

export function formModal(o: FormModalOptions) {
  openDialog(close => <FormModalView o={o} onClose={close} />);
}
