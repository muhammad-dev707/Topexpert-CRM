// Ish haqi ulushi: har o'qituvchi guruhlaridagi to'lovlar, unga tegishli ulush, to'langan oylik va qoldiq
import { teacherShare } from '@/pages/HR/Teachers';
import { money, som } from '@/utils/formatters';
import { store } from '@/services/store';
import { sum } from '@/utils/format';
import { idxCol, Kpis } from '../../components/cells';
import { ReportPage, type ReportCol, type Row } from '../../components/ReportPage';

const build = () => {
  const rows: Row[] = store.data.teachers.map(t => ({ t, ...teacherShare(t) }));
  const total = sum(rows, r => r.total), share = sum(rows, r => r.share);
  const cols: ReportCol[] = [
    idxCol,
    { label: "O'qituvchi bo'yicha", render: r => r.t.fullname, csv: r => r.t.fullname },
    { label: "To'lov miqdori", num: true, render: r => money(r.total) },
    { label: "O'qituvchi uchun ulush", num: true, render: r => money(r.share) },
    { label: 'Oylik', num: true, render: r => money(r.paid) },
    { label: 'Qoldiq', num: true, render: r => <b className={r.rest > 0 ? 'text-bad' : 'text-ok'}>{money(r.rest)}</b> },
  ];
  return { top: <Kpis items={[["Jami to'lovlar", som(total)], ["O'qituvchilar ulushi", som(share)], ['Ulush foizi', (total ? Math.round(share / total * 100) : 0) + '%']]} />, cols, rows };
};

export const SalaryShareReport = () => <ReportPage id="salshare" title="Ish haqi ulushi tahlili" build={build} />;
