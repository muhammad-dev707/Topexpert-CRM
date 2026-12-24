// Xodimlar ro'yhati (forma O'qituvchilar bilan umumiy: pages/HR/Staff)
import { money } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol, Muted } from '@/components/common/cells';
import { DEPARTMENTS, staffFields, staffPrefill, staffTransform } from '../Staff/staff';

const cfg: CrudConfig = {
  id: 'workers', col: 'workers', title: 'Xodimlar', addLabel: "Xodim qo'shish", search: r => r.fullname + (r.phone || ''), modalSize: 'lg',
  fields: staffFields('worker'), prefill: r => staffPrefill(r, 'worker'), transform: staffTransform,
  filters: [{ key: 'dept', label: "Bo'lim bo'yicha", options: DEPARTMENTS, test: (r, v) => r.department === v }],
  cols: [
    indexCol,
    { label: 'Xodim', key: 'fullname', sort: r => r.fullname },
    { label: "Bo'lim / lavozim", render: r => <>{r.position || nameOf('roles', r.roleId)}<br /><Muted>{r.department || ''}</Muted></> },
    { label: 'Stavka', render: r => (r.rate ? <>{r.rate} <Muted>{r.workForm || ''}</Muted></> : '—') },
    { label: 'Telefon', render: r => <>{r.phone || ''}{r.phone2 && <><br /><Muted>{r.phone2}</Muted></>}</> },
    { label: 'Ish haqi', render: r => <>{money(r.salary)} <Muted>{r.salaryType || ''}</Muted></> },
    { label: 'Forma', render: r => (r.hasPassword ? <Badge tone="ok">Kirish bor</Badge> : <Badge>—</Badge>) },
  ],
};

export const WorkersPage = () => <CrudPage cfg={cfg} />;
