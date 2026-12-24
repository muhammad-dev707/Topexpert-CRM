// Yozuvni qo'shish / tahrirlash oynasi (eski editModal): maydonlar, saqlash, xodim va o'qituvchi uchun parol
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '@/services/api';
import { save } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { BaseRecord } from '@/utils/types';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Modal, openDialog } from '../Modal';
import { controlClass } from './controls';
import { FormFields } from './FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from './fields';

type Rec = Record<string, unknown>;

export interface EditModalOptions {
  col: string;
  title?: string;
  fields: FieldDef[];
  rec?: Rec;
  size?: 'sm' | 'md' | 'lg';
  transform?: (d: Rec, rec: Rec) => Rec | void;
  after?: (saved: BaseRecord) => unknown;
  extraBody?: ReactNode;
}

function PasswordBlock({ isNew, value, onChange }: { isNew: boolean; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(isNew);
  const [show, setShow] = useState(false);
  return (
    <div className="mt-3.5 flex flex-col items-start gap-2.5">
      {isNew ? (
        <label className="mb-1 block text-field font-semibold text-subtle">Parol (tizimga kirish uchun)</label>
      ) : (
        <Button size="sm" className="font-semibold text-primary" onClick={() => { if (open) onChange(''); setOpen(o => !o); }}>
          {open ? "− Parolni o'zgartirmaslik" : '+ Parolni tahrirlash'}
        </Button>
      )}
      {open && (
        <div className="flex w-full flex-col gap-1.5">
          <label className="relative m-0 block w-full">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Yangi parol qo'shish"
              autoFocus={!isNew}
              className={`${controlClass} w-full pr-10.5`}
              value={value}
              onChange={e => onChange(e.target.value)}
            />
            <button
              type="button"
              title="Parolni ko'rsatish"
              onClick={() => setShow(s => !s)}
              className={`absolute top-1/2 right-1.5 grid -translate-y-1/2 cursor-pointer place-items-center border-0 bg-transparent p-1.5 ${show ? 'text-primary' : 'text-muted'}`}
            >
              <Icon name="eye" className="size-4.5" />
            </button>
          </label>
          <small className="text-muted">
            {isNew
              ? "Kamida 6 belgi. Parol qo'yilmasa, xodim tizimga kira olmaydi (keyin «Tahrirlash»da qo'yish mumkin)."
              : "Kamida 6 belgi. Saqlangach eski parol bilan kirib bo'lmaydi — faqat shu yangi parol ishlaydi."}
          </small>
        </div>
      )}
    </div>
  );
}

function EditModalView({ opts, onClose }: { opts: EditModalOptions; onClose: () => void }) {
  const { col, fields, rec = {}, transform, after } = opts;
  const isNew = !rec.id;
  const pwEdit = col === 'teachers' || col === 'workers';
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, rec));
  const [password, setPassword] = useState('');
  const body = useRef<HTMLDivElement>(null);

  // eski oyna kabi: ochilganda birinchi maydonga fokus
  useEffect(() => {
    body.current?.querySelector<HTMLElement>('input:not([type=hidden]):not([type=file]),select,textarea')?.focus();
  }, []);

  const submit = async () => {
    if (pwEdit && password && password.length < 6) throw new Error("Parol kamida 6 belgidan iborat bo'lsin");
    let d = readValues(fields, values);
    if (transform) d = transform(d, rec) || d;
    const obj: Rec = { ...rec, ...d };
    delete obj.password;
    const saved = await save(col, obj);
    if (password) await api('/api/password', 'POST', { col, id: rec.id || saved?.id, password });
    toast(password ? 'Saqlandi, parol yangilandi' : 'Saqlandi', 'ok');
    await after?.(saved);
    return true;
  };

  return (
    <Modal title={opts.title || (isNew ? "Yangi qo'shish" : 'Tahrirlash')} size={opts.size} onClose={onClose} onOk={submit}>
      <div ref={body}>
        <FormFields fields={fields} values={values} onChange={setValues} />
        {opts.extraBody}
        {pwEdit && <PasswordBlock isNew={isNew} value={password} onChange={setPassword} />}
      </div>
    </Modal>
  );
}

export function editModal(opts: EditModalOptions) {
  openDialog(close => <EditModalView opts={opts} onClose={close} />);
}
