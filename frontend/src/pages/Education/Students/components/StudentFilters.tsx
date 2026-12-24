// Talabalar ro'yxati filtrlari: ism, telefon, guruh, yo'nalish, o'qituvchi, teg, «Qarzdorlar», «Tozalash»
import { store } from '@/services/store';
import { Button } from '@/components/common/Button';
import { Filters, Select, TextInput } from '@/components/common/form/controls';
import { Icon } from '@/components/common/Icon';

export interface StudentFilter {
  q: string;
  phone: string;
  group: string;
  course: string;
  teacher: string;
  tag: string;
  status: string;
  debt: boolean;
}
export const EMPTY_FILTER: StudentFilter = { q: '', phone: '', group: '', course: '', teacher: '', tag: '', status: '', debt: false };

type TextKey = 'q' | 'phone' | 'group' | 'course' | 'teacher' | 'tag';

interface Props {
  f: StudentFilter;
  debtors: number;
  onChange: (key: TextKey, value: string) => void;
  onDebt: () => void;
  onClear: () => void;
}

const debtBtn = 'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-control border px-3.5 py-2 font-[inherit] text-body';

export function StudentFilters({ f, debtors, onChange, onDebt, onClear }: Props) {
  const opts = (rows: Record<string, any>[], label = 'name') => rows.map(r => ({ value: r.id, label: String(r[label]) }));
  const sel = (key: TextKey, placeholder: string, options: { value: number; label: string }[]) => (
    <Select className="min-w-filter" placeholder={placeholder} options={options} value={f[key]} onChange={e => onChange(key, e.target.value)} />
  );
  return (
    <Filters>
      <TextInput className="min-w-filter" placeholder="Ism bo'yicha" value={f.q} onChange={e => onChange('q', e.target.value)} />
      <TextInput className="min-w-filter" placeholder="Telefon raqam bo'yicha" value={f.phone} onChange={e => onChange('phone', e.target.value)} />
      {sel('group', 'Guruh tanlang', opts(store.data.groups))}
      {sel('course', "Yo'nalish bo'yicha", opts(store.data.directions || []))}
      {sel('teacher', "O'qituvchi bo'yicha", opts(store.data.teachers, 'fullname'))}
      {sel('tag', "Tag bo'yicha", opts((store.data.tags || []).filter(t => t.type === 'Talaba')))}
      <button
        type="button"
        title="Balansi manfiy o'quvchilar"
        className={`${debtBtn} ${f.debt ? 'border-bad bg-bad text-white' : 'border-bad-line bg-bad-l text-bad'}`}
        onClick={onDebt}
      >
        <Icon name="money" className="size-btn-icon shrink-0" />
        Qarzdorlar
        <b className={`ml-1 rounded-count px-1.75 ${f.debt ? 'bg-on-dark' : 'bg-white'}`}>{debtors}</b>
      </button>
      <Button onClick={onClear}>Tozalash</Button>
    </Filters>
  );
}
