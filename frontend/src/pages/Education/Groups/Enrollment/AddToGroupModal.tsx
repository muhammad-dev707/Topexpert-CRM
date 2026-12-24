// «Guruhga qo'shish» oynasi: bir vaqtda bir nechta talaba (qidiruvli ro'yxatdan belgilanadi).
// «O'qimoqda» — har talabaga shartnoma oynasi ketma-ket ochiladi; «Sinov darsida» — shartnomasiz, hammasi birdaniga.
import { useState } from 'react';
import { balanceSubgroups, groupStudents } from '@/utils/helpers';
import { by, nameOf, op, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import type { Group } from '@/utils/types';
import { contractModal, type ContractDraft } from '@/pages/Finance/Contracts';
import { controlClass } from '@/components/common/form/controls';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';

export interface AddToGroupOptions {
  studentId?: number;
  groupId?: number;
  status?: 'Aktiv' | 'Sinov';
  after?: () => unknown;
}

// Sanalar oyna ochilganda beriladi (initialValues), modul yuklanganda emas
const FIELDS: FieldDef[] = [
  { key: 'groupId', label: 'Guruh', type: 'select', ref: 'groups', required: true },
  { key: 'status', label: 'Holati', type: 'select', options: [{ value: 'Aktiv', label: "O'qimoqda" }, { value: 'Sinov', label: 'Sinov darsida' }], default: 'Aktiv' },
  { key: 'joinedAt', label: "Guruhga qo'shilgan sana", type: 'date' },
  { key: 'startDate', label: 'Boshlanish sanasi', type: 'date' },
];

// guruhda allaqachon bor talabalar
const inGroup = (gid: number) => new Set(store.data.enrollments.filter(e => e.groupId === gid).map(e => e.studentId));
const without = (picked: Set<number>, gid: number) => { const busy = inGroup(gid); return new Set([...picked].filter(id => !busy.has(id))); };

function AddToGroupModal({ opts, onClose }: { opts: AddToGroupOptions; onClose: () => void }) {
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(FIELDS, { groupId: opts.groupId, status: opts.status || 'Aktiv', joinedAt: todayISO(), startDate: todayISO() }));
  const gid = Number(values.groupId);
  const [picked, setPicked] = useState(() => without(new Set(opts.studentId ? [Number(opts.studentId)] : []), gid));
  const [q, setQ] = useState('');

  const busy = inGroup(gid);
  const t = q.trim().toLowerCase();
  const rows = (store.data.students || [])
    .filter(x => !t || String(x.fullname || '').toLowerCase().includes(t) || String(x.phone || '').replace(/\D/g, '').includes(t.replace(/\D/g, '') || '\u0000'))
    .sort((a, b) => (Number(picked.has(b.id)) - Number(picked.has(a.id))) || String(a.fullname).localeCompare(String(b.fullname)))
    .slice(0, 300);
  const free = rows.filter(x => !busy.has(x.id));
  const allChecked = free.length > 0 && free.every(x => picked.has(x.id));

  const toggle = (id: number, on: boolean) => setPicked(p => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n; });
  const toggleAll = (on: boolean) => setPicked(p => { const n = new Set(p); free.forEach(x => (on ? n.add(x.id) : n.delete(x.id))); return n; });
  const changeForm = (next: FormValues) => {
    if (next.groupId !== values.groupId) setPicked(p => without(p, Number(next.groupId)));
    setValues(next);
  };

  const submit = async () => {
    const d = readValues(FIELDS, values) as { groupId: number; status: string; joinedAt: string; startDate: string };
    const ids = [...picked].filter(id => !inGroup(d.groupId).has(id));
    if (!ids.length) throw new Error('Kamida bitta talabani belgilang');
    const g = by<Group & { roomId?: number }>('groups', d.groupId)!;
    const room = by<{ id: number; capacity: number }>('rooms', g.roomId);
    if (room && groupStudents(g.id).length + ids.length > room.capacity) throw new Error(`Xona sig'imi (${room.capacity}) yetmaydi: bo'sh joy ${Math.max(0, room.capacity - groupStudents(g.id).length)} ta`);
    const enroll = async (sid: number, c?: ContractDraft) => {
      // shartnoma bo'lsa — oylik to'lov = yillik shartnoma summasi (chegirma bilan) / 10
      const body = { ...d, studentId: sid };
      await op('enroll', c ? { ...body, yearly: c.amount, monthlyPrice: Math.round(Number(c.amount || 0) / 10) } : body); // yozilish + oylik narx yechilishi serverda
    };
    // «O'qimoqda» — har bir talabaga shartnoma: oynalar ketma-ket ochiladi
    if (d.status === 'Aktiv') {
      const next = (i: number) => contractModal({
        studentId: ids[i],
        groupId: d.groupId,
        title: ids.length > 1 ? `O'qishga qabul — shartnoma (${i + 1}/${ids.length})` : undefined,
        onSave: async c => { await enroll(ids[i], c); await balanceSubgroups(g.id); toast(`${nameOf('students', ids[i], 'fullname')} guruhga qo'shildi`, 'ok'); },
        after: async () => { if (i + 1 < ids.length) next(i + 1); else await opts.after?.(); },
      });
      next(0);
      return;
    }
    // «Sinov darsida» — shartnomasiz, hammasi birdaniga
    let ok = 0;
    const errs: string[] = [];
    for (const sid of ids) {
      try { await enroll(sid); ok++; } catch (e) { errs.push(`${nameOf('students', sid, 'fullname')}: ${(e as Error).message}`); }
    }
    if (ok) { await balanceSubgroups(g.id); toast(`${ok} ta talaba guruhga qo'shildi`, 'ok'); }
    if (errs.length) toast(errs.join('; '), 'err');
    await opts.after?.();
  };

  return (
    <Modal title="Guruhga qo'shish" onClose={onClose} onOk={submit}>
      <div>
        <label className="mb-1 block text-field font-medium text-subtle">
          Talabalar * <span className="text-muted">{picked.size ? `— tanlandi: ${picked.size}` : ''}</span>
        </label>
        <div className="overflow-hidden rounded-stat border border-line">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-2">
            <input
              autoFocus
              placeholder="Ism yoki telefon bo'yicha qidirish..."
              autoComplete="off"
              className={`${controlClass} w-full min-w-pick-search flex-1`}
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            <label className="m-0 flex cursor-pointer items-center gap-1.5 text-body font-normal whitespace-nowrap">
              <input type="checkbox" checked={allChecked} onChange={e => toggleAll(e.target.checked)} /> Ko'ringanlarni belgilash
            </label>
          </div>
          <div className="max-h-pick-list overflow-auto">
            {rows.length ? rows.map(x => {
              const off = busy.has(x.id);
              return (
                <label
                  key={x.id}
                  className={`m-0 flex items-center gap-2.5 border-b border-line px-3 py-1.75 text-pick font-normal last:border-b-0 hover:bg-soft ${off ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                >
                  <input type="checkbox" value={x.id} checked={picked.has(x.id)} disabled={off} onChange={e => toggle(x.id, e.target.checked)} />
                  <span className="flex-1">{String(x.fullname)}</span>
                  <small className="text-muted">{off ? 'guruhda bor' : String(x.phone || '')}</small>
                </label>
              );
            }) : <div className="p-2.5 text-muted">Topilmadi</div>}
          </div>
        </div>
      </div>
      <FormFields fields={FIELDS} values={values} onChange={changeForm} />
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function addToGroupModal(opts: AddToGroupOptions = {}) {
  openDialog(close => <AddToGroupModal opts={opts} onClose={close} />);
}
