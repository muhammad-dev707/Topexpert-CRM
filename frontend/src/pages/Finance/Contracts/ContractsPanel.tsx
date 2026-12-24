// O'quvchi kartasidagi «Shartnomalar» paneli: ro'yxat, tahrirlash va chop etish
import { money } from '@/utils/formatters';
import { nameOf, store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable } from '@/components/common/DataTable';
import { contractEditModal } from './ContractEditModal';
import { discLabel, printContract, type Contract } from './contracts';

const fd = (iso: string) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');

export function ContractsPanel({ studentId, after }: { studentId: number; after?: () => unknown }) {
  const rows = ((store.data.contracts || []) as Contract[]).filter(c => c.studentId === studentId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return (
    <DataTable
      id="sc"
      rowKey={c => c.id}
      rows={rows}
      empty="Shartnoma yo'q"
      cols={[
        { label: '№', render: c => <b>{c.number}</b> },
        { label: 'Sana', render: c => fd(c.date) },
        { label: 'Guruh', render: c => nameOf('groups', c.groupId) },
        { label: 'Asl summa', num: true, render: c => money(c.baseAmount) },
        { label: 'Holati', render: c => <Badge tone={c.discount === 'grant' ? 'ok' : c.discount === '0' ? 'default' : 'warn'}>{discLabel(c.discount)}</Badge> },
        { label: 'Summa', num: true, render: c => <b>{money(c.amount)}</b> },
        {
          label: '',
          render: c => (
            <>
              <Button size="sm" icon="edit" title="Tahrirlash" onClick={() => contractEditModal(c, after)}>Tahrirlash</Button>{' '}
              <Button size="sm" icon="print" onClick={() => printContract(c)}>Shartnoma</Button>
            </>
          ),
        },
      ]}
    />
  );
}
