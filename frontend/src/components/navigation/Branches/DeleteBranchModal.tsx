// Filialni o'chirish: nomini to'liq yozib tasdiqlash shart (baza serverdagi zaxira papkasida qoladi)
import { useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { toast } from '@/components/common/toast';
import { type Branch } from '@/services/store';
import { controlClass } from '@/components/common/form/controls';
import { Modal } from '@/components/common/Modal';

interface Props {
  id: string;
  name: string;
  onClose: () => void;
  after: (r: { branches: Branch[]; left?: unknown }) => void;
}

export function DeleteBranchModal({ id, name, onClose, after }: Props) {
  const [confirm, setConfirm] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  const ok = async () => {
    const r = await api<{ branches: Branch[]; left?: unknown }>('/api/branches/' + id, 'DELETE', { confirm: confirm.trim() });
    toast(`«${name}» filiali o'chirildi`, 'ok');
    after(r);
  };
  return (
    <Modal title="Filialni o'chirish" size="sm" okText="O'chirish" okVariant="primaryDanger" okDisabled={confirm.trim().toLowerCase() !== name.toLowerCase()} onClose={onClose} onOk={ok}>
      <p className="mx-0 mt-0 mb-2.5">«<b>{name}</b>» filiali va uning barcha ma'lumotlari (o'quvchilar, guruhlar, to'lovlar, xodimlar) ro'yxatdan olib tashlanadi. Shu filial xodimlari tizimga kira olmaydi.</p>
      <p className="mx-0 mt-0 mb-2.5 text-body text-muted">Ma'lumotlar bazasi serverdagi zaxira papkasida saqlanib qoladi.</p>
      <div>
        <label htmlFor="brdc" className="mb-1 block text-field font-medium text-subtle">Tasdiqlash uchun filial nomini yozing: <b>{name}</b></label>
        <input id="brdc" ref={input} value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="off" className={`${controlClass} w-full`} />
      </div>
    </Modal>
  );
}
