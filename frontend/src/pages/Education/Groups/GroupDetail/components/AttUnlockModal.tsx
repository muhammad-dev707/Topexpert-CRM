// Davomatni ochib berish (faqat O'quv bo'limi / CEO): kunlik, haftalik yoki oylik sanalar uchun, tanlangan muddatgacha
import { useState } from 'react';
import { save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Field, FormGrid, Select, TextInput } from '@/components/common/form/controls';
import { Modal, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../../../components/FormModal';
import { tashMs, tashNow, type Rec } from '../../../lib/core';

const DUR_H: Record<string, number> = { '1h': 1, '3h': 3, '24h': 24, '3d': 72, '7d': 168 };
const dots = (iso: string) => iso.split('-').reverse().join('.');

function range(kind: string, d: string): [string, string] {
  if (kind === 'day') return [d, d];
  if (kind === 'month') { const [y, m] = d.split('-').map(Number); return [`${d.slice(0, 7)}-01`, `${d.slice(0, 7)}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`]; }
  const dt = new Date(d + 'T00:00:00Z'), mon = new Date(dt.getTime() - ((dt.getUTCDay() + 6) % 7) * 864e5);
  return [mon.toISOString().slice(0, 10), new Date(mon.getTime() + 6 * 864e5).toISOString().slice(0, 10)];
}

function AttUnlockView({ group: g, after, onClose }: { group: Rec; after: () => unknown; onClose: () => void }) {
  const n = tashNow();
  const [v, setV] = useState({ kind: 'day', date: n.date, teacherId: '', scope: 'this', dur: 'eod' });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const ref = useFirstFocus<HTMLDivElement>();
  const [a, b] = range(v.kind, v.date || n.date);
  const teachers = (store.data.teachers as Rec[]).slice().sort((x, y) => String(x.fullname).localeCompare(String(y.fullname)));
  const ok = async () => {
    const now = Date.now();
    const until = v.dur === 'eod' ? tashMs(n.date, 24 * 60 - 1) : now + DUR_H[v.dur] * 3600e3;
    await save('attUnlocks', { kind: v.kind, from: a, to: b, teacherId: Number(v.teacherId) || null, groupId: v.scope === 'this' ? g.id : null, until: new Date(until).toISOString(), createdBy: store.user?.id || null, createdByName: store.user?.fullname || '' });
    toast('Davomat ochib berildi', 'ok'); await after();
  };
  return (
    <Modal title="Davomatni ochib berish" okText="Ochib berish" onClose={onClose} onOk={ok}>
      <div ref={ref} className="contents">
        <FormGrid>
          <Field label="Davr" required><Select className="w-full" value={v.kind} onChange={set('kind')} options={[{ value: 'day', label: 'Kunlik' }, { value: 'week', label: 'Haftalik' }, { value: 'month', label: 'Oylik' }]} /></Field>
          <Field label="Sana" required><TextInput className="w-full" type="date" value={v.date} max={n.date} onChange={set('date')} /></Field>
          <Field label="O'qituvchi"><Select className="w-full" value={v.teacherId} onChange={set('teacherId')} placeholder="Barcha o'qituvchilar" options={teachers.map(t => ({ value: t.id, label: t.fullname }))} /></Field>
          <Field label="Guruh"><Select className="w-full" value={v.scope} onChange={set('scope')} options={[{ value: 'this', label: `Faqat ${g.name}` }, { value: 'all', label: 'Barcha guruhlar' }]} /></Field>
          <Field label="Qancha vaqt ochiq tursin" required>
            <Select className="w-full" value={v.dur} onChange={set('dur')} options={[{ value: 'eod', label: 'Bugun oxirigacha (23:59)' }, { value: '1h', label: '1 soat' }, { value: '3h', label: '3 soat' }, { value: '24h', label: '24 soat' }, { value: '3d', label: '3 kun' }, { value: '7d', label: '7 kun' }]} />
          </Field>
        </FormGrid>
        <p className="mt-2 mb-0 text-muted">{`O'qituvchilar ${a === b ? dots(a) : dots(a) + ' — ' + dots(b)} kunlari davomatini istalgan vaqtda (08:30–18:00 dan tashqari ham) belgilay oladi.`}</p>
      </div>
    </Modal>
  );
}

export function attUnlockModal(g: Rec, after: () => unknown) {
  openDialog(close => <AttUnlockView group={g} after={after} onClose={close} />);
}
