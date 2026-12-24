// Yangiliklar: hikoya / banner va o'quvchilarga eslatmalar
import { fdate } from '@/utils/formatters';
import { nameOf } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'news', title: 'Yangiliklar',
  tabs: [
    {
      key: 'n', label: 'Hikoya / Banner', col: 'news', addLabel: "Hikoya / banner qo'shish",
      fields: [
        { key: 'kind', label: 'Turi', type: 'select', options: ['Hikoya', 'Banner'] },
        { key: 'name', label: 'Nomi', required: true },
        { key: 'until', label: 'Qachongacha', type: 'date' },
        { key: 'views', label: "Ko'rishlar", type: 'number', default: 0 },
      ],
      cols: [indexCol, { label: 'Turi', key: 'kind' }, { label: 'Nomi', key: 'name' }, { label: 'Tugash vaqti', render: r => fdate(r.until) }, { label: "Ko'rishlar", key: 'views' }],
    },
    {
      key: 'r', label: 'Eslatmalar', col: 'studentNotes', addLabel: "Yangi eslatma qo'shish",
      fields: [
        { key: 'studentId', label: 'Talabani tanlang', type: 'select', ref: 'students', refLabel: 'fullname' },
        { key: 'note', label: 'Eslatma', type: 'textarea', required: true },
      ],
      cols: [{ label: 'Kimga', render: r => nameOf('students', r.studentId, 'fullname') }, { label: 'Eslatma', key: 'note' }],
    },
  ],
};

export const NewsPage = () => <CrudPage cfg={cfg} />;
