// Arxiv: arxivlangan yozuvlarni ko'rish, qidirish, tiklash va butunlay o'chirish
import { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { archived, load, loadArchive } from '@/services/store';
import { esc, fdate } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { exportCsv } from '@/utils/format';
import { nodeText } from '@/utils/nodeText';
import type { RouteParams } from '@/utils/reactPage';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Filters, TextInput } from '@/components/common/form/controls';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { ARCH } from './archiveConfig';

type Rec = Record<string, any>;
type Col = Column<Rec> & { csv?: (r: Rec, i: number) => unknown };

// Talaba holati belgisi (eski stBadge('Chetlashgan'))
const Expelled = () => <span className="inline-block rounded-badge px-2 py-0.5 text-label font-medium whitespace-nowrap bg-bad-l text-expelled">● Chetlashgan</span>;

export function ArchivePage({ params }: { params?: RouteParams }) {
  const kind = params?.kind || '';
  const cfg = ARCH[kind];
  const refresh = useRefresh();
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => { if (cfg) loadArchive().then(() => setReady(true)); }, [cfg]);

  if (!cfg) return <div className="rounded-card bg-card p-6.5 text-center text-bad shadow-card">Topilmadi</div>;
  if (!ready) return null;

  let rows = ((archived()?.[cfg.col] || []) as Rec[]).slice().sort((a, b) => String(b._archivedAt).localeCompare(String(a._archivedAt)));
  if (q) rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

  const restore = async (id: number) => {
    await api(`/api/${cfg.col}/${id}/restore`, 'POST');
    // yo'nalish tiklansa — u bilan birga arxivlangan guruhlar ham qaytadi
    if (cfg.col === 'directions') for (const g of ((archived()?.groups || []) as Rec[]).filter(g => g.archivedByDirection === id)) { await api(`/api/groups/${g.id}/restore`, 'POST'); await api(`/api/groups/${g.id}`, 'PUT', { archivedByDirection: null }); }
    await load(); await loadArchive(); toast('Tiklandi', 'ok'); refresh();
  };
  const hardDelete = (id: number) =>
    confirmDialog("Yozuv butunlay o'chiriladi va qaytarib bo'lmaydi!", async () => { await api(`/api/${cfg.col}/${id}?hard=1`, 'DELETE'); await loadArchive(); refresh(); }, "O'chirish");

  const cols: Col[] = [
    { label: 'T/r', render: (_, i) => i },
    ...cfg.cols.map(([label, f]): Col => ({ label, render: r => String(f(r) ?? ''), csv: r => esc(f(r) ?? '') })),
    ...(cfg.col === 'students' ? [{ label: 'Status', render: () => <Expelled />, csv: () => 'Chetlashgan' }] : []),
    { label: "O'chirilgan sana", render: r => fdate(r._archivedAt) },
    {
      label: 'Harakatlar',
      render: r => <><Button size="sm" variant="ok" onClick={() => restore(r.id)}>Tiklash</Button>{' '}<Button size="sm" variant="danger" icon="trash" onClick={() => hardDelete(r.id)} /></>,
      csv: () => '',
    },
  ];
  const doExport = () => exportCsv('arxiv-' + kind, cols.filter(c => c.label && c.label !== 'Harakatlar').map(c => ({ label: c.label, csv: (r: Rec, i: number) => (c.csv ? c.csv(r, i) : nodeText(c.render(r, i))) })), rows);

  return (
    <>
      <PageHead title={cfg.title}>
        <Button icon="download" onClick={doExport}>Eksport</Button>
      </PageHead>
      <Card>
        <Filters>
          <TextInput className="min-w-filter" placeholder="Qidirish..." value={q} onChange={e => setQ(e.target.value)} />
        </Filters>
        <DataTable id={'arch' + kind} cols={cols} rows={rows} empty="Arxiv bo'sh" rowKey={r => r.id} />
      </Card>
    </>
  );
}
