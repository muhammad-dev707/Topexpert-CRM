// Lid kartasi: ma'lumotlarini tahrirlash, talabaga aylantirish, sinov darsiga qo'shish, SMS va arxivga o'tkazish
import { useRef, useState } from 'react';
import { archive, save, store, toast } from '@/shared/legacy';
import type { Lid } from '@/shared/types';
import { Button } from '@/shared/ui/Button';
import { FormFields } from '@/shared/ui/form/FormFields';
import { initialValues, readValues, type FormValues } from '@/shared/ui/form/fields';
import { confirmDialog, Modal, openDialog } from '@/shared/ui/Modal';
import { smsModal } from '@/features/marketing/sms/send/SmsSendModal';
import { useFirstFocus } from '../useFirstFocus';
import { createLidStudent, lidFields, lidStudentOf, nowISO } from '../lids.logic';

type Redraw = () => unknown;

function LidCardModal({ lid, draw, onClose }: { lid: Lid; draw?: Redraw; onClose: () => void }) {
  const fields = lidFields();
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, lid));
  const body = useFirstFocus();
  const busy = useRef(false);

  const lidStudent = async () => {
    const existing = lidStudentOf(lid);
    if (existing) return existing;
    if (busy.current) return null;
    busy.current = true;
    try { return await createLidStudent(lid); } finally { busy.current = false; }
  };

  const convert = async () => {
    const had = !!lidStudentOf(lid);
    const s = await lidStudent();
    if (!s) return;
    const fin = store.data.stages.find(x => x.name === "To'liq to'lov");
    await save('lids', { ...lid, stageId: fin?.id || lid.stageId, stageChangedAt: nowISO() });
    toast(had ? 'Bu lid allaqachon talabaga aylantirilgan' : 'Talaba yaratildi', 'ok');
    onClose();
    location.hash = '#/students/' + s.id;
  };

  // Liddan sinov darsiga: talaba yaratiladi va guruhga «Sinov darsida» holatida qo'shiladi
  const trial = async () => {
    const s = await lidStudent();
    if (!s) return;
    onClose();
    location.hash = '#/students/' + s.id;
    const { addToGroupModal } = (await import('@/legacy/actions.js')) as { addToGroupModal: (o: { studentId: number; status: string }) => void };
    addToGroupModal({ studentId: s.id, status: 'Sinov' });
  };

  const remove = () =>
    confirmDialog("Lid arxivga o'tkaziladi", async () => {
      await archive('lids', lid.id);
      onClose();
      draw?.();
    });

  const submit = async () => {
    const d = readValues(fields, values);
    const moved = d.stageId !== lid.stageId;
    await save('lids', { ...lid, ...d, ...(moved ? { stageChangedAt: nowISO() } : {}) });
    toast('Saqlandi', 'ok');
    draw?.();
  };

  return (
    <Modal title={lid.name} size="lg" okText="Saqlash" onClose={onClose} onOk={submit}>
      <div ref={body}>
        <FormFields fields={fields} values={values} onChange={setValues} />
        <div className="mt-3.5 flex flex-wrap gap-2">
          <Button variant="ok" icon="grad" onClick={convert}>Talabaga aylantirish</Button>
          <Button className="text-trial hover:text-trial" onClick={trial}>Sinov darsiga qo'shish</Button>
          <Button icon="mail" onClick={() => smsModal([lid])}>SMS jo'natish</Button>
          <Button variant="danger" icon="trash" onClick={remove}>Arxivga</Button>
        </div>
      </div>
    </Modal>
  );
}

// Istalgan joydan ochish; draw — saqlangandan keyin sahifani qayta chizish
export function openLid(lid: Lid, draw?: Redraw) {
  openDialog(close => <LidCardModal lid={lid} draw={draw} onClose={close} />);
}
