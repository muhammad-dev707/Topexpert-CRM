// Oxirgi berilgan sertifikatlar (8 ta) va jami sertifikat olgan o'quvchilar
import { nameOf } from '@/services/store';
import type { BaseRecord } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { MiniTable } from './MiniTable';
import { Panel } from './Panel';

type Cert = BaseRecord & { studentId?: number; number?: string; level?: string; date?: string; issuedAt?: string; createdAt?: string };

export function CertificatesPanel({ latest, total }: { latest: Cert[]; total: number }) {
  return (
    <Panel icon="award" color="#0f766e" title={<>Sertifikat olganlar <small className="text-muted">{`(jami ${total} nafar)`}</small></>} more="#/certificates/olganlar">
      {latest.length ? (
        <MiniTable
          head={["O'quvchi", 'Sertifikat', 'Sana']}
          rows={latest.map(c => [
            <a href={`#/students/${c.studentId}`}>{nameOf('students', c.studentId, 'fullname')}</a>,
            <>{(c.number || '') + (c.level ? ' ' : '')}{c.level ? <Badge tone="ok">{c.level}</Badge> : null}</>,
            String(c.date || c.issuedAt || c.createdAt || '').slice(0, 10),
          ])}
        />
      ) : (
        <div className="p-6.5 text-center text-bad">Hali sertifikat berilmagan</div>
      )}
    </Panel>
  );
}
