// Telegram bot aktivligi: botga ulangan ota-onalar
import { esc, fdate } from '@/utils/formatters';
import { Badge } from '@/components/common/Badge';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const cols: ReportCol[] = [
    idxCol,
    { label: 'Ota-ona (Telegram)', render: r => r.father || r.fullname, csv: r => r.father },
    { label: "Bog'langan o'quvchi(lar)", render: r => r.fullname, csv: r => esc(r.fullname) },
    { label: "Kanal a'zoligi", render: r => (r.telegram ? <Badge tone="ok">Ha</Badge> : <Badge>Yo'q</Badge>) },
    { label: '/start bosgan sana', render: r => (r.telegram ? fdate(r.createdAt) : '—') },
  ];
  return { cols, rows: list('students').filter(s => s.telegram), empty: "Botga ulangan ota-onalar yo'q" };
};

export const TelegramReport = () => <ReportPage id="tgact" title="Telegram bot aktivligi" build={build} />;
