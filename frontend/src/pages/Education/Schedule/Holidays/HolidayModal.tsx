// Dam olish kunlari: ro'yxat + qo'shish (holidays). Shu kunlari darslar jadvalda va davomatda chiqmaydi.
// Guruhlar sahifasi (eski groups.js) ham shu oynani ochadi: holidayModal(after, { groupId, date })
import { useEffect, useRef, useState } from 'react';
import { archive, nameOf, save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import type { BaseRecord } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal, openDialog, confirmDialog } from '@/components/common/Modal';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { fd } from '../LegacySchedule/model';

interface Holiday extends BaseRecord { name: string; date: string; to?: string | null; groupId?: number | null }

export function holidayModal(after?: () => unknown, { groupId = null, date = '' }: { groupId?: number | string | null; date?: string } = {}) {
  const close = openDialog(c => <HolidayModal after={after} groupId={groupId} date={date} close={c} />);
  return { close };
}

function HolidayModal({ after, groupId, date, close }: { after?: () => unknown; groupId: number | string | null; date: string; close: () => void }) {
  const F: FieldDef[] = [
    { key: 'name', label: 'Nomi', required: true, placeholder: "Masalan: Qishki ta'til" },
    { key: 'date', label: 'Boshlanish sanasi', type: 'date', required: true },
    { key: 'to', label: "Tugash sanasi (bir kun bo'lsa bo'sh)", type: 'date' },
    { key: 'scope', label: 'Kimlar uchun', type: 'select', required: true, options: [{ value: 'all', label: 'Barcha guruhlar' }, ...(store.data.groups || []).map(g => ({ value: String(g.id), label: `Faqat ${g.name}` }))] },
  ];
  const [values, setValues] = useState<FormValues>(() => initialValues(F, { date, scope: groupId ? String(groupId) : 'all' }));
  const [, bump] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { body.current?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea')?.focus(); }, []);
  const hs = ((store.data.holidays || []) as Holiday[]).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const del = (id: number) => confirmDialog("Dam olish kuni o'chiriladi", async () => { await archive('holidays', id); bump(x => x + 1); after?.(); });
  const onOk = async () => {
    const d = readValues(F, values) as { name: string; date: string; to: string; scope: string }; d.name = String(d.name).trim();
    if (d.to && d.to < d.date) throw new Error("Tugash sanasi boshlanishidan oldin bo'lmasin");
    await save('holidays', { name: d.name, date: d.date, to: d.to && d.to !== d.date ? d.to : null, groupId: d.scope && d.scope !== 'all' ? Number(d.scope) : null, affectBalance: false });
    toast(`«${d.name}» qo'shildi`, 'ok');
    setValues(v => ({ ...v, name: '', date: '', to: '' })); after?.();
    return false; // oyna ochiq qoladi — yana qo'shish mumkin
  };
  return (
    <Modal title="Dam olish kunlari" okText="Qo'shish" onClose={close} onOk={onOk}>
      <div ref={body}>
        <div data-hlist className="flex max-h-tt-hlist flex-col gap-2 overflow-auto">
          {hs.length ? hs.map(h => (
            <div key={h.id} className="flex items-center gap-2.5 rounded-stat border border-line px-3 py-2.5">
              <b className="flex-1 font-semibold">{h.groupId ? `${h.name} ` : h.name}{h.groupId ? <Badge tone="pri">{nameOf('groups', h.groupId)}</Badge> : null}</b>
              <span className="text-muted">{h.to && h.to !== h.date ? `${fd(h.date)} — ${fd(h.to)}` : fd(h.date)}</span>
              <Button size="sm" icon="trash" title="O'chirish" data-hdel={h.id} onClick={() => del(h.id)} />
            </div>
          )) : <div className="text-muted">Hali dam olish kuni kiritilmagan</div>}
        </div>
        <h4 className="mx-0 mt-4 mb-2">Yangi dam olish</h4>
        <FormFields fields={F} values={values} onChange={setValues} />
      </div>
    </Modal>
  );
}
