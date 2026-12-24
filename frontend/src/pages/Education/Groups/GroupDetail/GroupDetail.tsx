// Guruh sahifasi: chapda guruh kartasi va o'quvchilar, o'ngda tablar (fanlar, davomat, baholash, qarzdorlik, ...)
import { useState } from 'react';
import { by, store } from '@/services/store';
import { smsModal } from '@/pages/Marketing/Sms/Send/SmsSendModal';
import { exportCsv } from '@/utils/format';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Tabs } from '@/components/common/Tabs';
import { Empty } from '../../components/Empty';
import { groupStudents, subOf, type Enr, type Rec } from '../../lib/core';
import { addToGroupModal, discountModal, removeFromGroup } from '../../lib/actions';
import { DiscountTable } from '../../Students/StudentDetail/components/DiscountsTab';
import { groupModal } from '../components/GroupModal';
import { AttendanceTab } from './components/AttendanceTab';
import { GradesTab } from './components/GradesTab';
import { GroupDebtTab } from './components/GroupDebtTab';
import { GroupExamsTab } from './components/GroupExamsTab';
import { GroupHistoryTab } from './components/GroupHistoryTab';
import { GroupInfoCard } from './components/GroupInfoCard';
import { GroupNoteTab } from './components/GroupNoteTab';
import { RatingTab } from './components/RatingTab';
import { MonthBar, SubjectHead } from './components/SubjectBar';
import { SubjectsTab } from './components/SubjectsTab';
import { attOps, records, subjOpts } from './groupDetail.logic';

type TabKey = 'subj' | 'att' | 'grade' | 'tasks' | 'debt' | 'disc' | 'rate' | 'exam' | 'hist' | 'note';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'subj', label: 'Fanlar' }, { key: 'att', label: 'Davomat (fan)' }, { key: 'grade', label: 'Baholash (fan)' }, { key: 'tasks', label: 'Mashqlar' },
  { key: 'debt', label: 'Qarzdorlik' }, { key: 'disc', label: 'Chegirma' }, { key: 'rate', label: 'Reyting' }, { key: 'exam', label: 'Imtihonlar' },
  { key: 'hist', label: 'Tarix' }, { key: 'note', label: 'Izoh' },
];

export function GroupDetail({ params }: { params: { id?: string } }) {
  const refresh = useRefresh();
  const [tab, setTab] = useState<TabKey>('subj');
  const [gsub, setGsub] = useState('');
  const [debtOnly, setDebtOnly] = useState(false);
  const [ym, setYm] = useState(() => { const now = new Date(); return { year: now.getFullYear(), month: now.getMonth() }; });
  const g = by<Rec>('groups', params.id);
  if (!g) return <Empty card>Guruh topilmadi</Empty>;

  const sts = (groupStudents(g.id) as (Enr & { student: Rec })[]).sort((a, b) => a.student.fullname.localeCompare(b.student.fullname));
  const opts = subjOpts(g.id);
  // davomat / baholash tabida fan tanlanmagan bo'lsa — birinchi fan
  const sel = (tab === 'att' || tab === 'grade') && !opts.some(o => o.v === gsub) ? opts[0]?.v || '' : gsub;
  if (sel !== gsub) setGsub(sel);
  const cur = opts.find(o => o.v === sel);
  const subjId = cur ? cur.x.courseId : null;
  const L = cur?.L || '';
  const ops = attOps(g.id, subjId, L);
  const asts = L ? sts.filter(e => subOf(e, subjId!) === L) : sts;

  const monthBar = <MonthBar year={ym.year} month={ym.month} onYear={year => setYm({ ...ym, year })} onMonth={month => setYm({ ...ym, month })} />;
  const head = cur ? <SubjectHead opts={opts} cur={cur} count={asts.length} onChange={setGsub} /> : <Empty>Avval «Fanlar» tabida guruhga fan biriktiring</Empty>;
  const exportStudents = () => exportCsv('guruh-' + g.id, [
    { label: 'Talaba', csv: (e: Enr & { student: Rec }) => e.student.fullname },
    { label: 'Telefon', csv: e => e.student.phone },
    { label: 'Balans', csv: e => e.student.balance },
  ], sts);

  return (
    <div className="grid grid-cols-[var(--spacing-split)_1fr] items-start gap-4 max-wide:grid-cols-1 [&>*]:min-w-0">
      <div className="[&>*+*]:mt-3">
        <GroupInfoCard
          group={g}
          students={sts}
          on={{
            edit: () => groupModal(g, refresh),
            remove: id => removeFromGroup(by('enrollments', id), refresh),
            add: () => addToGroupModal({ groupId: g.id, after: refresh }),
            sms: () => smsModal(sts.map(e => e.student) as never),
            exportCsv: exportStudents,
          }}
        />
      </div>
      <Card>
        <Tabs items={TABS} value={tab} onChange={setTab} />
        {tab === 'subj' && <SubjectsTab group={g} sts={sts} refresh={refresh} enter={v => { setGsub(v); setTab('att'); }} />}
        {tab === 'att' && <>{head}{cur && <AttendanceTab group={g} sts={asts} year={ym.year} month={ym.month} ops={ops} refresh={refresh} monthBar={monthBar} />}</>}
        {tab === 'grade' && <>{head}{cur && <GradesTab group={g} sts={asts} year={ym.year} month={ym.month} subjId={subjId} ops={ops} refresh={refresh} monthBar={monthBar} />}</>}
        {tab === 'tasks' && <Empty muted>Mashqlar kutubxonasidan topshiriq biriktirilmagan. Sozlamalar → Kutubxona bo'limidan material qo'shing.</Empty>}
        {tab === 'debt' && <GroupDebtTab group={g} sts={sts} debtOnly={debtOnly} setDebtOnly={setDebtOnly} />}
        {tab === 'disc' && <>
          <Button variant="primary" icon="plus" className="mb-2.5" onClick={() => discountModal({ groupId: g.id, after: refresh })}>Chegirma qo'shish</Button>
          <DiscountTable id="gd" rows={records('discounts').filter(d => Number(d.groupId) === g.id)} student refresh={refresh} />
        </>}
        {tab === 'rate' && <RatingTab group={g} sts={sts} />}
        {tab === 'exam' && <GroupExamsTab group={g} sts={sts} refresh={refresh} />}
        {tab === 'hist' && <GroupHistoryTab group={g} sts={sts} />}
        {tab === 'note' && <GroupNoteTab group={g} />}
      </Card>
    </div>
  );
}
