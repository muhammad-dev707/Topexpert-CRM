// Takliflar (xodimlar yuborgan)
import { fdate } from '@/utils/formatters';
import { idxCol } from '../../components/cells';
import { list } from '../../components/lib';
import { ReportPage, type ReportCol } from '../../components/ReportPage';

const build = () => {
  const cols: ReportCol[] = [idxCol, { label: 'Yaratgan foydalanuvchi', key: 'user' }, { label: 'Xabar', key: 'message' }, { label: 'Sana', render: r => fdate(r._createdAt) }];
  return { cols, rows: list('feedback'), empty: "Takliflar yo'q" };
};

export const SuggestionsReport = () => <ReportPage id="sugg" title="Takliflar" build={build} />;
