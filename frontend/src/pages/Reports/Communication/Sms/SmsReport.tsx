// Yuborilgan SMS'lar ro'yxati va SMS balansi
import { esc, money } from '@/utils/formatters';
import { store } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { idxCol, Kpis } from '../../components/cells';
import { dateTime, list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const log = list('smsLog');
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Kimga', key: 'to' },
    { label: 'Telefon', key: 'phone' },
    { label: 'Matn', key: 'text' },
    { label: 'Sana', render: r => dateTime(r.date) },
    { label: 'Holat', render: r => <Badge tone="ok">{r.status}</Badge>, csv: r => esc(r.status) },
  ];
  return {
    top: <Kpis items={[['Yuborilgan SMS', log.length], ['SMS balansi', money((store.data.settings?.[0] as Record<string, unknown> | undefined)?.smsBalance || 0)]]} />,
    cols,
    rows: log.slice().reverse(),
    empty: 'SMS yuborilmagan',
  };
};

export const SmsReport = () => <ReportPage id="smslist" title="Yuborilgan smslar ro'yxati" build={build} />;
