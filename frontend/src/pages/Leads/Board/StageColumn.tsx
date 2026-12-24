// Kanban ustuni — bitta bo'lim: sarlavha (nomi va soni), birinchisida «+ Qo'shish», qolganlarida nomini o'zgartirish
import { useState, type DragEvent } from 'react';
import type { Lid, Stage } from '@/utils/types';
import { Button } from '@/components/common/Button';
import { LidTile } from './LidTile';

interface Props {
  stage: Stage;
  first: boolean;
  lids: Lid[];
  isStale: (lid: Lid) => boolean;
  onAdd: () => void;
  onRename: () => void;
  onOpen: (lid: Lid) => void;
  onDropLid: (lidId: string) => void;
}

export function StageColumn({ stage, first, lids, isStale, onAdd, onRename, onOpen, onDropLid }: Props) {
  const [over, setOver] = useState(false);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    onDropLid(e.dataTransfer.getData('text/plain'));
  };
  return (
    <div
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`flex max-h-kanban-max w-kanban min-w-kanban flex-none flex-col rounded-kanban bg-kanban p-2.5 ${over ? 'outline-2 outline-primary outline-dashed' : ''}`}
    >
      <h4 className="mb-2 flex items-center justify-between text-body text-kanban-head">
        <span>{`${stage.name} (${lids.length})`}</span>
        {first ? (
          <Button size="sm" variant="primary" onClick={onAdd}>+ Qo'shish</Button>
        ) : (
          <span><Button size="sm" icon="edit" title="Nomini o'zgartirish" onClick={onRename} /></span>
        )}
      </h4>
      <div className="flex min-h-10 flex-1 flex-col gap-2 overflow-y-auto">
        {lids.map(l => <LidTile key={l.id} lid={l} stale={isStale(l)} onOpen={() => onOpen(l)} />)}
      </div>
    </div>
  );
}
