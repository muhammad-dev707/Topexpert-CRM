// «Sertifikatlar» tabi: qo'shish, ko'rish, tahrirlash, o'chirish
import { archive, by } from '@/services/store';
import { Button } from '@/components/common/Button';
import { DataTable, type Column } from '@/components/common/DataTable';
import { confirmDialog } from '@/components/common/Modal';
import { fdate, type Rec } from '../../../lib/core';
import { certificateModal, viewCertificate } from '../../../lib/actions';

// Daraja belgisi (A1 … C2) ranglari
const LVL: Record<string, string> = {
  A1: 'border-chip-line bg-soft-2 text-control',
  A2: 'border-chip-line bg-soft-2 text-control',
  B1: 'border-lvl-b1-line bg-lvl-b1-bg text-lvl-b1',
  B2: 'border-lvl-b2-line bg-lvl-b2-bg text-lvl-b2',
  C1: 'border-ok-line bg-ok-soft text-ok-strong',
  C2: 'border-warn-line bg-lvl-c2-bg text-lvl-c2',
};

export function LevelBadge({ level }: { level: string }) {
  const k = String(level).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (
    <span className={`inline-block min-w-9.5 rounded-control border px-2.5 py-0.75 text-center text-body font-extrabold tracking-lvl ${LVL[k] || 'border-lvl-line bg-lvl-bg text-lvl'}`}>{level}</span>
  );
}

export function CertificatesTab({ certs, studentId, refresh }: { certs: Rec[]; studentId: number; refresh: () => void }) {
  const del = (id: number) => confirmDialog('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', id); refresh(); }, 'O‘chirish');
  const cols: Column<Rec>[] = [
    { label: 'Raqami', render: c => <b>{c.number || '—'}</b> },
    { label: 'Til', render: c => c.language || c.course || '—' },
    { label: 'Daraja', render: c => (c.level ? <LevelBadge level={c.level} /> : <span className="text-muted">—</span>) },
    { label: 'Umumiy ball', render: c => (c.overall != null ? String(c.overall) : '—') },
    { label: 'Berilgan sana', render: c => fdate(c.date || c.issuedAt) },
    { label: 'Amal qilish muddati', render: c => (c.validUntil ? fdate(c.validUntil) : '—') },
    {
      label: '',
      render: c => (
        <>
          {c.file?.data && <Button size="sm" icon="eye" onClick={() => viewCertificate(by('certificates', c.id))}>Ko‘rish</Button>}
          <Button size="sm" icon="edit" onClick={() => certificateModal({ certificate: by('certificates', c.id), after: refresh })} />
          <Button size="sm" variant="danger" icon="trash" onClick={() => del(c.id)} />
        </>
      ),
    },
  ];
  return (
    <>
      <div className="mb-2.5"><Button variant="primary" icon="plus" onClick={() => certificateModal({ studentId, after: refresh })}>Sertifikat qo'shish</Button></div>
      <DataTable id="scert" cols={cols} rows={certs} rowKey={c => c.id} empty="Sertifikat yo‘q" />
    </>
  );
}
