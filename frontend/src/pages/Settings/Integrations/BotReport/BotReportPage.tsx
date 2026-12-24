// Hisobot boti: qaysi xodimlarga Telegram hisobot yuboriladi
import { nameOf, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'botr', col: 'workers', title: 'Hisobot bot — xodimlar', noAdd: true, noEdit: true, noDelete: true,
  cols: [
    indexCol,
    { label: 'Nomi', key: 'fullname' },
    { label: 'Lavozimlar', render: r => nameOf('roles', r.roleId) },
    {
      label: 'Telegram hisobot',
      render: r => (
        <label>
          <input
            type="checkbox"
            defaultChecked={!!r.botReport}
            onChange={async e => { await save('workers', { ...r, botReport: e.target.checked }); toast('Saqlandi', 'ok'); }}
          />{' '}
          Yoqilgan
        </label>
      ),
    },
  ],
};

export const BotReportPage = () => <CrudPage cfg={cfg} />;
