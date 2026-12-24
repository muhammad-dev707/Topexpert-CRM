// Filial nomini o'zgartirish
import { useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { toast } from '@/components/common/toast';
import { type Branch } from '@/services/store';
import { controlClass, Field } from '@/components/common/form/controls';
import { Modal } from '@/components/common/Modal';
import { enterSubmits } from './keys';

interface Props {
  id: string;
  old: string;
  onClose: () => void;
  after: (r: { branches: Branch[] }) => void;
}

export function RenameBranchModal({ id, old, onClose, after }: Props) {
  const [name, setName] = useState(old);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.select(); input.current?.focus(); }, []);
  const ok = async () => {
    const nm = name.trim().replace(/\s+/g, ' ');
    if (!nm) throw new Error('Filial nomini kiriting');
    if (nm === old) return;
    const r = await api<{ branches: Branch[] }>('/api/branches/' + id, 'PUT', { name: nm });
    toast(`Filial nomi «${nm}» ga o'zgartirildi`, 'ok');
    after(r);
  };
  return (
    <Modal title="Filial nomini o'zgartirish" size="sm" okText="Saqlash" onClose={onClose} onOk={ok}>
      <Field label="Filial nomi *" htmlFor="bren">
        <input id="bren" ref={input} value={name} onChange={e => setName(e.target.value)} onKeyDown={enterSubmits} autoComplete="off" className={`${controlClass} w-full`} />
      </Field>
    </Modal>
  );
}
