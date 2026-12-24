// Sotuv bo'limi → Lidlar: voronka (kanban), filtrlar, lid qo'shish, bo'limlar
import { useState } from 'react';
import { store } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import { editModal } from '@/components/common/form/EditModal';
import { KanbanBoard } from './Board/KanbanBoard';
import { filterLids, lidFields, nowISO, sortedStages, type LidFilter } from './lids.logic';
import { addStageModal } from './Stages/StageModals';
import { LidsToolbar } from './Toolbar/LidsToolbar';

export function LidsPage() {
  const refresh = useRefresh();
  const [filter, setFilter] = useState<LidFilter>({ q: '', course: '', assignee: '' });
  const list = filterLids(filter);

  const addLid = (stageId?: number) =>
    editModal({
      col: 'lids',
      title: "Yangi lid qo'shish",
      fields: lidFields(),
      rec: { stageId: stageId || store.data.stages[0]?.id, assigneeId: store.user?.id },
      transform: d => ({ ...d, stageChangedAt: nowISO() }),
      after: refresh,
    });

  return (
    <>
      <LidsToolbar filter={filter} onFilter={setFilter} total={list.length} onAddStage={() => addStageModal(refresh)} onAddLid={() => addLid()} />
      <KanbanBoard stages={sortedStages()} lids={list} onAddLid={addLid} draw={refresh} />
    </>
  );
}
