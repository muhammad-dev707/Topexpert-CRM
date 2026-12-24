// Kanbandagi lid kartochkasi: ism, telefon, yo'nalish, qo'shilgan sana. Sudrab boshqa bo'limga o'tkaziladi
import { fdate, nameOf } from '@/shared/legacy';
import type { Lid } from '@/shared/types';
import { Tag } from '@/shared/ui/Badge';
import { Icon } from '@/shared/ui/Icon';

const line = 'my-0.5 text-subtle';

export function LidTile({ lid, stale, onOpen }: { lid: Lid; stale: boolean; onOpen: () => void }) {
  return (
    <div
      draggable
      onDragStart={e => e.dataTransfer.setData('text/plain', String(lid.id))}
      onClick={onOpen}
      className={`cursor-grab rounded-control px-2.5 py-2.25 text-field shadow-lid ${stale ? 'bg-lid-stale' : 'bg-white'}`}
    >
      <div className="mt-0.5 mb-1 font-semibold text-lid-name"><Icon name="user" />{` ${lid.name}`}</div>
      <div className={line}><Icon name="phone" />{` ${lid.phone || ''}`}</div>
      {lid.directionId ? <div className={line}><Tag>{nameOf('directions', lid.directionId)}</Tag></div> : null}
      <div className={line}><Icon name="cal" />{` ${fdate(lid.createdAt)}`}</div>
    </div>
  );
}
