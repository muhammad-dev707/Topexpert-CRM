// Ish haqi: o'qituvchilar oyligi (avtomatik), tariflar, audit, to'langan ish haqlari, bonuslar, hisobot
import { useState } from 'react';
import { salaryModal } from '@/pages/Finance/Salaries/modals';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';
import { Tabs } from '@/components/common/Tabs';
import { bonusModal } from '../BonusFine/components/BonusModal';
import { AuditPanel } from './components/AuditPanel';
import { PayrollPanel } from './components/PayrollPanel';
import { BonusList, SalaryList, ShareReport } from './components/SalaryLists';
import { TariffPanel } from './components/TariffPanel';
import { canPayroll } from './payroll.logic';

type Tab = 'auto' | 'tariffs' | 'audit' | 'sal' | 'bon' | 'rep';

export function Salaries() {
  const refresh = useRefresh();
  const [tab, setTab] = useState<Tab>(() => (canPayroll() ? 'auto' : 'sal'));
  const PT: [Tab, string][] = canPayroll() ? [['auto', "O'qituvchilar oyligi (avtomatik)"], ['tariffs', 'Tariflar'], ['audit', 'Audit jurnali']] : [];
  const items = [...PT, ['sal', "Ish haqi ro'yhati"], ['bon', "Bonuslar ro'yhati"], ['rep', 'Ish haqi hisoboti']].map(([key, label]) => ({ key: key as Tab, label }));
  const isPT = PT.some(x => x[0] === tab);

  return (
    <>
      <PageHead title="Ish haqi">
        <Button onClick={() => bonusModal(refresh)}>Yangi bonus qo'shish</Button>
        <Button variant="primary" icon="plus" onClick={() => salaryModal({}, refresh)}>Ish haqi qo'shish</Button>
      </PageHead>
      <Card>
        <Tabs items={items} value={tab} onChange={setTab} />
        {isPT && tab === 'auto' && <div><PayrollPanel redraw={refresh} /></div>}
        {isPT && tab === 'tariffs' && <div><TariffPanel redraw={refresh} /></div>}
        {isPT && tab === 'audit' && <div><AuditPanel /></div>}
        {tab === 'sal' && <SalaryList redraw={refresh} />}
        {tab === 'bon' && <BonusList />}
        {tab === 'rep' && <ShareReport redraw={refresh} />}
      </Card>
    </>
  );
}
