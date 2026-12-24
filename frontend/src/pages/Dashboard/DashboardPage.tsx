// Bosh sahifa (Dashboard): davr bo'yicha asosiy ko'rsatkichlar, yo'nalishlar, ustozlar, sertifikatlar va filiallar
import { useState } from 'react';
import { money } from '@/utils/formatters';
import { Card } from '@/components/common/Card';
import { dashboardStats, dayVals, enrDate, period, rangeOf, som, type Period } from './dashboard.logic';
import { KpiCard } from './components/Kpi/KpiCard';
import { Sparkline } from './components/Kpi/Sparkline';
import { BarChart } from './components/Panels/BarChart';
import { CertificatesPanel } from './components/Panels/CertificatesPanel';
import { Panel, PanelTitle } from './components/Panels/Panel';
import { TopTeachersPanel } from './components/Panels/TopTeachersPanel';
import { PeriodBar } from './components/Period/PeriodBar';

export function DashboardPage() {
  const [p, setP] = useState<Period>(() => ({ ...period }));
  // tanlangan davr sahifadan chiqib qaytganda ham saqlanadi
  const change = (patch: Partial<Period>) => { Object.assign(period, patch); setP({ ...period }); };
  const [from, to] = rangeOf(p);
  const s = dashboardStats(from, to);
  const amount = (x: Record<string, any>) => x.amount as number;

  return (
    <>
      <PeriodBar period={p} range={[from, to]} onChange={change} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3.5">
        <KpiCard label="Jami o'quvchilar" value={s.studentTotal} icon="users" color="#2563eb" href="/students" extra={<Sparkline vals={dayVals(s.newS)} color="#2563eb" />} />
        <KpiCard label="Yangi o'quvchilar" value={s.newS.length} icon="userPlus" color="#0891b2" href="/students" extra={<Sparkline vals={dayVals(s.newS)} color="#0891b2" />} />
        <KpiCard label="Faol o'quvchilar" value={s.stat["O'qimoqda"] || 0} icon="grad" color="#3b82f6" href="/students" extra={<Sparkline vals={dayVals(s.activeEnr, undefined, enrDate)} color="#3b82f6" />} />
        <KpiCard label="Sinovdagi o'quvchilar" value={s.stat['Sinov darsida'] || 0} icon="userPlus" color="#6366f1" href="/students" extra={<Sparkline vals={dayVals(s.trialEnr, undefined, enrDate)} color="#6366f1" />} />
        <KpiCard label="Akademik ta'tildagilar" value={s.stat["Akademik ta'til"] || 0} icon="calClock" color="#0ea5e9" href="/students" extra={<Sparkline vals={dayVals(s.frozenEnr, undefined, enrDate)} color="#0ea5e9" />} />
        <KpiCard label="Faollashtirilgan o'quvchilar" value={s.activated} icon="clipboard" color="#14b8a6" href="/students" extra={<Sparkline vals={dayVals(s.activeEnr, undefined, enrDate)} />} />
        <KpiCard label="Birinchi to'lovni qilganlar" value={s.firstPays.length} icon="card" color="#7c3aed" href="/finance/payments" extra={<Sparkline vals={dayVals(s.firstPays)} />} />
        <KpiCard label="Umumiy sotuv konversiyasi" value={s.conv + '%'} icon="percent" color="#c026d3" href="/lids" />
        <KpiCard label="Eng katta yo'qotish bosqichi" value={s.worst && s.worst.n ? s.worst.s.name : '—'} icon="filter" color="#ea580c" href="/reports/lost-lids" size="sm" />
        <KpiCard label="Ro'yxatdan o'tgan lidlar" value={s.lids.length} icon="users" color="#db2777" href="/lids" extra={<Sparkline vals={dayVals(s.lids)} />} />
        <KpiCard label="Birinchi to'lov qilgan lidlar" value={s.convertedNew.length} icon="shield" color="#a16207" href="/lids" extra={<Sparkline vals={dayVals(s.convertedNew, undefined, l => l.stageChangedAt || l.createdAt)} />} />
        <KpiCard label="Sertifikat olganlar" value={s.certStudents} icon="award" color="#0f766e" href="/certificates/olganlar" extra={<Sparkline vals={dayVals(s.certificates)} color="#0f766e" />} />
        <KpiCard label="Guruhlar soni" value={s.groupCount} icon="layers" color="#2563eb" href="/groups" />
        <KpiCard label="To'lovlar" value={som(s.paysSum)} icon="wallet" color="#16a34a" href="/finance/payments" size="sm" extra={<Sparkline vals={dayVals(s.pays, amount)} />} />
        <KpiCard label="Daromadlar" value={som(s.incSum)} icon="coins" color="#059669" href="/reports/income-analysis" size="sm" extra={<Sparkline vals={dayVals(s.inc, amount)} />} />
        <KpiCard label="Kirim" value={som(s.kirim)} icon="trending" color="#65a30d" href="/reports/cashflow" size="sm" />
        <KpiCard label="Xarajatlar" value={som(s.expSum)} icon="receipt" color="#dc2626" href="/finance/expenses" size="sm" />
        <KpiCard label="Ish haqi" value={som(s.salSum)} icon="briefcase" color="#d97706" href="/finance/salaries" size="sm" />
        <KpiCard label="Chiqim" value={som(s.chiqim)} icon="share" color="#e11d48" href="/reports/cashflow" size="sm" />
        <KpiCard label="Qarzdorlik summasi" value={money(s.debtSum)} icon="landmark" color="#b91c1c" href="/finance/debtors" size="debt" />
        <KpiCard label="Qarzdorlar soni" value={s.debtors.length} icon="userX" color="#e11d48" href="/finance/debtors" />
      </div>
      <div className="mt-3.5 grid grid-cols-[repeat(auto-fit,minmax(var(--spacing-panel),1fr))] gap-3.5">
        <Panel icon="layers" color="#7c3aed" title="Yo'nalishlar bo'yicha guruhlar soni" more="#/groups"><BarChart items={s.courseG} green /></Panel>
        <Panel icon="grad" color="#0d9488" title="Yo'nalishlar bo'yicha o'quvchilar soni" more="#/students"><BarChart items={s.courseS} /></Panel>
        <TopTeachersPanel top={s.teachTop} />
        <CertificatesPanel latest={s.latestCerts} total={s.certTotal} />
        <Card>
          <PanelTitle icon="building" color="#4f46e5">Filiallar bo'yicha faol o'quvchilar</PanelTitle>
          <div className="mt-2.5"><BarChart items={[{ label: s.center, value: s.stat["O'qimoqda"] || 0 }]} green /></div>
        </Card>
      </div>
    </>
  );
}
