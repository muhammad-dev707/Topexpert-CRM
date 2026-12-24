// «Audit jurnali» tabi: ish haqi hisobidagi amallar (kim, qachon, nima)
import { store } from '@/services/store';
import { DataTable, type Column } from '@/components/common/DataTable';
import { dt, monthLabel, type AuditRow } from '../payroll.logic';

const cols: Column<AuditRow>[] = [
  { label: 'Vaqt', render: r => dt(r.at) },
  { label: 'Kim', render: r => r.by || '' },
  { label: 'Amal', render: r => <b>{r.action}</b> },
  { label: 'Oy', render: r => (r.month ? monthLabel(r.month) : '—') },
  { label: 'Tafsilot', render: r => r.details || '' },
];

export function AuditPanel() {
  const rows = ((store.data.auditLog || []) as AuditRow[]).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.id - a.id);
  return <DataTable id="audit" perPage={30} rows={rows} cols={cols} rowKey={r => r.id} empty="Jurnal bo'sh" />;
}
