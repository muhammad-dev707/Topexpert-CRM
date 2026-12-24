// Filiallar oynasi: ro'yxat, boshqa filialga o'tish, yangi filial qo'shish.
// Nomini o'zgartirish va o'chirish — faqat asosiy filial CEO'si. Filial xodimi — faqat ko'radi.
import { useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { branchList } from '@/utils/helpers';
import { store, type Branch } from '@/services/store';
import { toast } from '@/components/common/toast';
import { controlClass, Field } from '@/components/common/form/controls';
import { Modal, openDialog } from '@/components/common/Modal';
import { BranchList } from './BranchList';
import { DeleteBranchModal } from './DeleteBranchModal';
import { enterSubmits } from './keys';
import { RenameBranchModal } from './RenameBranchModal';

export const branches = (): Branch[] => store.user!.branches || branchList().map((name, i) => ({ id: i ? null : '', name, main: !i }));
export const nameOfBranch = (id: string) => branches().find(b => b.id === id)?.name || '';

// Boshqa filialga o'tish: sahifa to'liq qayta yuklanadi
async function go(id: string) {
  try {
    await api('/api/branch', 'POST', { id });
    toast('Filialga o\'tilmoqda…', 'ok');
    location.hash = '#/';
    location.reload();
  } catch (e) { toast((e as Error).message, 'err'); }
}

function BranchesModal({ onClose }: { onClose: () => void }) {
  const [, setVer] = useState(0);
  const [name, setName] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const curId = store.user!.branch?.id || '';
  const manage = !!store.user!.ceo && !store.user!.b; // nomini o'zgartirish va o'chirish — faqat asosiy filial CEO'si
  useEffect(() => { input.current?.focus(); }, []);

  // Nom o'zgargach yoki o'chirilgach: ro'yxat yangilanadi; joriy filial bo'lsa — sahifa qayta yuklanadi
  const after = (r: { branches: Branch[] }, reload: unknown) => {
    store.user!.branches = r.branches;
    if (reload) { location.hash = '#/'; location.reload(); return; }
    setVer(v => v + 1);
  };
  const rename = (id: string) => openDialog(close => <RenameBranchModal id={id} old={nameOfBranch(id)} onClose={close} after={r => after(r, id === curId)} />);
  const remove = (id: string) => openDialog(close => <DeleteBranchModal id={id} name={nameOfBranch(id)} onClose={close} after={r => after(r, r.left || id === curId)} />);

  const add = async () => {
    const nm = name.trim().replace(/\s+/g, ' ');
    if (!nm) throw new Error('Filial nomini kiriting');
    if (branchList().some(b => b.toLowerCase() === nm.toLowerCase())) throw new Error('Bunday filial allaqachon bor');
    const r = await api<{ branches: Branch[] }>('/api/branches', 'POST', { name: nm });
    store.user!.branches = r.branches;
    toast(`«${nm}» filiali qo'shildi`, 'ok');
    setName('');
    setVer(v => v + 1);
    return false;
  };

  return (
    <Modal title="Filiallar" size="sm" okText="Filial qo'shish" onClose={onClose} onOk={add}>
      <p className="mx-0 mt-0 mb-2.5 text-body text-muted">Har bir filial — alohida ma'lumotlar bazasi. Filialni bosib, unga o'ting.</p>
      <BranchList list={branches()} curId={curId} manage={manage} go={go} rename={rename} remove={remove} />
      <div className="mt-3.5">
        <Field label="Yangi filial nomi *" htmlFor="brn">
          <input id="brn" ref={input} value={name} onChange={e => setName(e.target.value)} onKeyDown={enterSubmits} placeholder="Masalan: Chilonzor filiali" autoComplete="off" className={`${controlClass} w-full`} />
        </Field>
      </div>
    </Modal>
  );
}

// Filial xodimi uchun: faqat ro'yxat (boshqa filialga o'tib bo'lmaydi — tugmalar ishlamaydi)
function BranchViewModal({ onClose }: { onClose: () => void }) {
  const curId = store.user!.branch?.id || '';
  return (
    <Modal title="Filial" size="sm" okText="Yopish" onClose={onClose} onOk={() => {}}>
      <BranchList list={branches()} curId={curId} manage={false} go={() => {}} rename={() => {}} remove={() => {}} />
      <p className="mx-0 mt-2.5 mb-0 text-body text-muted">Siz shu filial xodimisiz — boshqa filialga o'tish mumkin emas.</p>
    </Modal>
  );
}

export function openBranches() {
  if (store.user!.b) openDialog(close => <BranchViewModal onClose={close} />);
  else openDialog(close => <BranchesModal onClose={close} />);
}
