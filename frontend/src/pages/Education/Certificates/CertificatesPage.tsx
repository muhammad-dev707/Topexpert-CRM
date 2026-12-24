// Sertifikatlar: standart — faqat sertifikat olganlar; /certificates/yoq — sertifikatsizlar.
// Guruh va F.I.O bo'yicha filtr; qatorda — ko'rish, tahrirlash, o'chirish yoki sertifikat qo'shish.
import { useState } from 'react';
import { archive, nameOf, store } from '@/services/store';
import { fdate } from '@/utils/formatters';
import type { RouteParams } from '@/utils/reactPage';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, resetTablePage, type Column } from '@/components/common/DataTable';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { certificateModal } from './CertificateModal';
import { LevelBadge } from './LevelBadge';
import type { Certificate } from './types';
import { viewCertificate } from './viewCertificate';

const TABLE_ID = 'certificates';
type Row = { id: number; fullname: string; _groupId?: number; certificate?: Certificate };

export function CertificatesPage({ params = {} }: { params?: RouteParams }) {
  const refresh = useRefresh();
  // sahifa ochilganda jadval birinchi sahifadan boshlanadi
  useState(() => resetTablePage(TABLE_ID));
  const [has, setHas] = useState(params.filter === 'yoq' ? 'no' : 'yes');
  const [groupId, setGroupId] = useState('');
  const [q, setQ] = useState('');

  const certs = () => (store.data.certificates || []) as Certificate[];
  const openAdd = (studentId: number | null = null, certificate: Certificate | null = null) => certificateModal({ studentId, certificate, after: refresh });

  const selectedGroup = Number(groupId) || null;
  const query = q.trim().toLowerCase();
  const enrollments = store.data.enrollments || [];
  const rows: Row[] = (store.data.students || [])
    .filter(s => {
      if (selectedGroup && !enrollments.some(e => Number(e.studentId) === Number(s.id) && Number(e.groupId) === selectedGroup)) return false;
      return !query || String(s.fullname || '').toLowerCase().includes(query);
    })
    .map(s => {
      const enr = enrollments.find(e => Number(e.studentId) === Number(s.id) && (!selectedGroup || Number(e.groupId) === selectedGroup));
      const certificate = certs().filter(c => Number(c.studentId) === Number(s.id)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
      return { ...s, fullname: String(s.fullname), _groupId: enr?.groupId, certificate };
    })
    .filter(r => (has === 'yes' ? r.certificate : has === 'no' ? !r.certificate : true));

  const remove = (id: number) => confirmDialog('Sertifikat o‘chirilsinmi?', async () => { await archive('certificates', id); refresh(); }, 'O‘chirish');

  const cols: Column<Row>[] = [
    {
      label: 'F.I.O',
      sort: r => r.fullname,
      render: r => (
        <>
          <a href={`#/students/${r.id}`} className="text-subtle hover:text-primary"><b>{r.fullname}</b></a>
          <br />
          <small className="text-muted">{nameOf('groups', r._groupId)}</small>
        </>
      ),
    },
    { label: 'Sertifikat', render: r => (r.certificate ? <Badge tone="ok">{`Berilgan · ${r.certificate.number || ''}`}</Badge> : <Badge tone="warn">Yo‘q</Badge>) },
    { label: 'Til', render: r => (r.certificate ? r.certificate.language || r.certificate.course || '—' : '—') },
    { label: 'Daraja', sort: r => r.certificate?.level || '', render: r => <LevelBadge level={r.certificate?.level} /> },
    { label: 'Umumiy ball', render: r => (r.certificate?.overall != null ? <b>{String(r.certificate.overall)}</b> : '—') },
    { label: 'Berilgan sana', sort: r => r.certificate?.date || '', render: r => (r.certificate ? fdate(r.certificate.date || r.certificate.issuedAt) : '—') },
    { label: 'Amal qilish muddati', render: r => (r.certificate?.validUntil ? fdate(r.certificate.validUntil) : '—') },
    {
      label: '',
      render: r => {
        const c = r.certificate;
        if (!c) return <Button size="sm" variant="primary" icon="plus" onClick={() => openAdd(r.id)}>Sertifikat qo‘shish</Button>;
        return (
          <>
            {c.file?.data && <Button size="sm" icon="eye" onClick={() => viewCertificate(c)}>Ko‘rish</Button>}
            <Button size="sm" icon="edit" title="Sertifikatni tahrirlash" onClick={() => openAdd(c.studentId, c)} />
            <Button size="sm" variant="danger" icon="trash" title="Sertifikatni o‘chirish" onClick={() => remove(c.id)} />
          </>
        );
      },
    },
  ];

  return (
    <>
      <PageHead title={has === 'no' ? 'Sertifikat olmaganlar' : 'Sertifikat olganlar'}>
        <Button variant="primary" icon="plus" onClick={() => openAdd()}>Sertifikat qo‘shish</Button>
      </PageHead>
      <Card>
        <Filters>
          <Select
            className="min-w-filter"
            options={[{ value: 'yes', label: 'Sertifikat olganlar' }, { value: 'no', label: 'Sertifikat olmaganlar' }]}
            value={has}
            onChange={e => { setHas(e.target.value); resetTablePage(TABLE_ID); }}
          />
          <Select
            className="min-w-filter"
            placeholder="Barcha guruhlar"
            options={store.data.groups.map(g => ({ value: g.id, label: g.name }))}
            value={groupId}
            onChange={e => { setGroupId(e.target.value); resetTablePage(TABLE_ID); }}
          />
          <TextInput className="min-w-filter" placeholder="Talaba F.I.O bo‘yicha" value={q} onChange={e => { setQ(e.target.value); resetTablePage(TABLE_ID); }} />
        </Filters>
        <DataTable id={TABLE_ID} cols={cols} rows={rows} perPage={25} rowKey={r => r.id} empty={has === 'yes' ? 'Sertifikat olgan talaba topilmadi' : 'Talaba topilmadi'} />
      </Card>
    </>
  );
}
