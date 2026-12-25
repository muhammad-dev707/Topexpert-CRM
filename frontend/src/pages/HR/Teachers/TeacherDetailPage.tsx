// O'qituvchi kartasi: sarlavha, ko'rsatkichlar va «Asosiy / Guruhlar / Moliya» tablari
import { useState } from 'react';
import { by } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import type { Teacher } from '@/utils/types';
import { Card } from '@/components/common/Card';
import { Tabs } from '@/components/common/Tabs';
import { salaryModal } from '@/pages/Finance/Salaries/modals';
import { TeacherFinanceTab } from './components/TeacherFinanceTab';
import { TeacherGroupsTab } from './components/TeacherGroupsTab';
import { TeacherHeader } from './components/TeacherHeader';
import { TeacherMainTab } from './components/TeacherMainTab';
import { TeacherAccess } from './components/TeacherAccess';
import { TeacherStatRow } from './components/TeacherStatRow';
import { TeacherTasksTab } from './components/TeacherTasksTab';
import { teacherGroups, teacherShare, teacherStats } from './teachers.logic';
import { openTeacherForm } from './teacherForm';

type TabKey = 'main' | 'groups' | 'fin' | 'tasks' | 'cabinet';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'main', label: 'Asosiy' },
  { key: 'groups', label: 'Guruhlar' },
  { key: 'fin', label: 'Moliya' },
  { key: 'tasks', label: 'Vazifalar' },
  { key: 'cabinet', label: 'Kabinet' },
];

export function TeacherDetailPage({ params }: { params: { id?: string } }) {
  const refresh = useRefresh();
  const [tab, setTab] = useState<TabKey>('main');

  const t = by<Teacher>('teachers', params.id);
  if (!t) return <Card className="p-6.5 text-center text-bad">Topilmadi</Card>;

  const groups = teacherGroups(t);
  const share = teacherShare(t);
  const stats = teacherStats(t, groups);

  return (
    <>
      <TeacherHeader
        teacher={t}
        students={stats.students}
        onEdit={() => openTeacherForm(t, refresh)}
        onPay={() => salaryModal({ ownerType: 'teacher', ownerId: t.id, amount: Math.max(0, share.rest) }, refresh)}
      />
      <TeacherStatRow stats={stats} teacherId={t.id} />
      <Card>
        <Tabs items={TABS} value={tab} onChange={setTab} />
        {tab === 'main' && <TeacherMainTab teacher={t} />}
        {tab === 'groups' && <TeacherGroupsTab teacher={t} groups={groups} />}
        {tab === 'fin' && <TeacherFinanceTab teacher={t} share={share} />}
        {tab === 'tasks' && <TeacherTasksTab teacher={t} onChange={refresh} />}
        {tab === 'cabinet' && <TeacherAccess teacher={t} onChange={refresh} />}
      </Card>
    </>
  );
}
