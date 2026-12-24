// Referral formalar
import { money } from '@/utils/formatters';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol } from '@/components/common/cells';

const cfg: CrudConfig = {
  id: 'ref', col: 'referrals', title: 'Referral formalar', addLabel: "Forma qo'shish",
  fields: [
    { key: 'name', label: 'Forma nomi', required: true },
    { key: 'title', label: 'Sarlavha' },
    { key: 'bg', label: 'Fon rangi', type: 'color' },
    { key: 'amount', label: 'Summa', type: 'number' },
    { key: 'trialCoins', label: "Sinovga qo'shganlik uchun coins", type: 'number' },
    { key: 'activeCoins', label: 'Activlashganlik uchun coins', type: 'number' },
    { key: 'thanks', label: 'Tasdiqlash matni', type: 'textarea' },
  ],
  cols: [
    indexCol,
    { label: 'Nomi', key: 'name' },
    { label: 'Lidlar soni', key: 'leads' },
    { label: 'Summa', render: r => money(r.amount) },
    { label: 'Sinovga coins', key: 'trialCoins' },
    { label: 'Activlashsa coins', key: 'activeCoins' },
  ],
};

export const ReferralPage = () => <CrudPage cfg={cfg} />;
