// Talaba kartasi: chapda ma'lumotlar va amallar, o'ngda tablar (guruhlar, qarzdorlik, to'lovlar, shartnomalar, ...)
import { useState } from 'react';
import { by, store } from '@/services/store';
import { smsModal } from '@/pages/Marketing/Sms/Send/SmsSendModal';
import { useRefresh } from '@/hooks/useRefresh';
import { Card } from '@/components/common/Card';
import { editModal } from '@/components/common/form/EditModal';
import { Tabs } from '@/components/common/Tabs';
import { Empty } from '../../components/Empty';
import { studentGroups, type Rec } from '../../lib/core';
import { addToGroupModal, discountModal, payModal, removeFromGroup } from '../../lib/actions';
import { studentFields, studentTransform } from '../studentFields';
import { CertificatesTab } from './components/CertificatesTab';
import { ContractsTab } from './components/ContractsTab';
import { DebtTab } from './components/DebtTab';
import { DiscountsTab } from './components/DiscountsTab';
import { ExamsTab } from './components/ExamsTab';
import { GroupsTab } from './components/GroupsTab';
import { HistoryTab } from './components/HistoryTab';
import { NotesTab } from './components/NotesTab';
import { PaymentsTab } from './components/PaymentsTab';
import { CallsTab, SmsTab } from './components/SmsTab';
import { StudentCard } from './components/StudentCard';
import { acadDebtModal, enrollmentStatusModal, leaveEndConfirm, leaveModal } from './components/studentModals';

type TabKey = 'groups' | 'debt' | 'pays' | 'contracts' | 'notes' | 'disc' | 'exams' | 'certs' | 'hist' | 'sms' | 'calls';

export function StudentDetail({ params }: { params: { id?: string } }) {
  const refresh = useRefresh();
  const [tab, setTab] = useState<TabKey>('groups');
  const s = by<Rec>('students', params.id);
  if (!s) return <Empty card>Talaba topilmadi</Empty>;

  const gs = studentGroups(s.id);
  const certs = ((store.data.certificates || []) as Rec[]).filter(c => Number(c.studentId) === s.id).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const tabs: { key: TabKey; label: string }[] = [
    { key: 'groups', label: 'Guruhlar' }, { key: 'debt', label: 'Qarzdorlik' }, { key: 'pays', label: "To'lovlar" }, { key: 'contracts', label: 'Shartnomalar' },
    { key: 'notes', label: 'Eslatma' }, { key: 'disc', label: 'Chegirma' }, { key: 'exams', label: 'Imtihonlar' },
    { key: 'certs', label: `Sertifikatlar${certs.length ? ` (${certs.length})` : ''}` }, { key: 'hist', label: 'Tarix' }, { key: 'sms', label: 'SMS' }, { key: 'calls', label: "Qo'ng'iroqlar" },
  ];
  const discount = () => discountModal({ studentId: s.id, after: refresh });

  return (
    <div className="grid grid-cols-[var(--spacing-split)_1fr] items-start gap-4 max-wide:grid-cols-1 [&>*]:min-w-0">
      <div className="[&>*+*]:mt-3">
        <StudentCard
          student={s}
          groups={gs}
          on={{
            edit: () => editModal({ col: 'students', fields: studentFields(), transform: (d, rec) => studentTransform({ ...d, id: rec.id }), rec: s, size: 'lg', after: refresh }),
            sms: () => smsModal([s as never]),
            pay: () => payModal({ studentId: s.id, after: refresh }),
            discount,
            addGroup: () => addToGroupModal({ studentId: s.id, after: refresh }),
            // sinov darsi: shartnomasiz, holati «Sinov darsida»
            trial: () => addToGroupModal({ studentId: s.id, status: 'Sinov', after: refresh }),
            leave: () => leaveModal(s, refresh),
            leaveEnd: () => leaveEndConfirm(s, refresh),
            acad: () => acadDebtModal(s, refresh),
          }}
        />
      </div>
      <Card>
        <Tabs items={tabs} value={tab} onChange={setTab} />
        {tab === 'groups' && <GroupsTab groups={gs} onStatus={id => enrollmentStatusModal(id, refresh)} onRemove={id => removeFromGroup(by('enrollments', id), refresh)} />}
        {tab === 'debt' && <DebtTab student={s} groups={gs} />}
        {tab === 'pays' && <PaymentsTab studentId={s.id} refresh={refresh} />}
        {tab === 'contracts' && <ContractsTab studentId={s.id} refresh={refresh} />}
        {tab === 'notes' && <NotesTab student={s} />}
        {tab === 'disc' && <DiscountsTab studentId={s.id} onAdd={discount} refresh={refresh} />}
        {tab === 'exams' && <ExamsTab studentId={s.id} />}
        {tab === 'certs' && <CertificatesTab certs={certs} studentId={s.id} refresh={refresh} />}
        {tab === 'hist' && <HistoryTab studentId={s.id} />}
        {tab === 'sms' && <SmsTab phone={s.phone} />}
        {tab === 'calls' && <CallsTab phone={s.phone} />}
      </Card>
    </div>
  );
}
