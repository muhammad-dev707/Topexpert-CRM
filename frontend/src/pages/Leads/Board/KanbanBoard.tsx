// Lidlar voronkasi: bo'limlar ustunlari, lidni sudrab ko'chirish («Rad qildi» ga — sabab so'raladi)
import { by } from '@/services/store';
import type { Lid, Stage } from '@/utils/types';
import { openLid } from '../LidCard/LidCardModal';
import { isStale, moveLid, stageLids } from '../lids.logic';
import { rejectModal } from '../Reject/RejectModal';
import { renameStageModal } from '../Stages/StageModals';
import { StageColumn } from './StageColumn';

interface Props {
  stages: Stage[];
  lids: Lid[];
  onAddLid: (stageId: number) => void;
  draw: () => void;
}

export function KanbanBoard({ stages, lids, onAddLid, draw }: Props) {
  const dropLid = async (stage: Stage, lidId: string) => {
    const lid = by<Lid>('lids', lidId);
    if (!lid || lid.stageId === stage.id) return;
    if (stage.name === 'Rad qildi') return rejectModal(lid, stage, draw);
    await moveLid(lid, stage.id);
    draw();
  };
  return (
    <div className="flex items-start gap-3 overflow-x-auto pb-3.5">
      {stages.map((s, i) => (
        <StageColumn
          key={s.id}
          stage={s}
          first={i === 0}
          lids={stageLids(lids, s.id)}
          isStale={l => isStale(l, i, stages.length)}
          onAdd={() => onAddLid(s.id)}
          onRename={() => renameStageModal(by<Stage>('stages', s.id)!, draw)}
          onOpen={l => openLid(by<Lid>('lids', l.id)!, draw)}
          onDropLid={id => dropLid(s, id)}
        />
      ))}
    </div>
  );
}
