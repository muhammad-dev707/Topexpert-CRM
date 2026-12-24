// Lidlar sahifasi yuqori qatori: qidiruv, yo'nalish va mas'ul bo'yicha filtr, jami soni, qo'shish tugmalari
import { store } from '@/services/store';
import { Button } from '@/components/common/Button';
import { Select, TextInput } from '@/components/common/form/controls';
import type { LidFilter } from '../lids.logic';

interface Props {
  filter: LidFilter;
  onFilter: (f: LidFilter) => void;
  total: number;
  onAddStage: () => void;
  onAddLid: () => void;
}

export function LidsToolbar({ filter, onFilter, total, onAddStage, onAddLid }: Props) {
  const set = (patch: Partial<LidFilter>) => onFilter({ ...filter, ...patch });
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <TextInput className="min-w-lid-search" placeholder="Ism yoki telefon raqam" value={filter.q} onChange={e => set({ q: e.target.value })} />
        <Select
          className="min-w-filter"
          placeholder="Barcha yo'nalishlar"
          options={(store.data.directions || []).map(c => ({ value: c.id, label: String(c.name) }))}
          value={filter.course}
          onChange={e => set({ course: e.target.value })}
        />
        <Select
          className="min-w-filter"
          placeholder="Barcha mas'ullar"
          options={store.data.workers.map(c => ({ value: c.id, label: c.fullname }))}
          value={filter.assignee}
          onChange={e => set({ assignee: e.target.value })}
        />
      </div>
      <div className="flex-1" />
      <span className="text-muted">Jami lidlar: <b>{total}</b></span>
      <Button icon="plus" onClick={onAddStage}>Yangi bo'lim</Button>
      <Button variant="primary" icon="plus" onClick={onAddLid}>Yangi lid</Button>
    </div>
  );
}
