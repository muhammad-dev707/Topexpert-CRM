// Lug'atlar: so'zlar va kategoriyalar
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'vocab', title: "Lug'atlar",
  tabs: [
    {
      key: 'w', label: "So'zlar", col: 'vocab', addLabel: "Lug'at yaratish",
      fields: [
        { key: 'uz', label: 'Uzbek', required: true },
        { key: 'en', label: 'English' },
        { key: 'ru', label: 'Russian' },
        { key: 'section', label: "Bo'lim" },
        { key: 'pos', label: 'Part Of Speech', type: 'select', options: ['noun', 'verb', 'adjective', 'adverb', 'other'] },
      ],
      cols: [indexCol, { label: 'Uzbek', key: 'uz' }, { label: 'English', key: 'en' }, { label: 'Russian', key: 'ru' }, { label: "Bo'lim", key: 'section' }, { label: 'Part Of Speech', key: 'pos' }],
    },
    { key: 'c', label: 'Kategoriyalar', col: 'vocabCats', addLabel: 'Kategoriya yaratish', fields: [{ key: 'name', label: 'Ism', required: true }], cols: [indexCol, { label: 'Nomi', key: 'name' }] },
  ],
};

export const VocabPage = () => <CrudPage cfg={cfg} />;
