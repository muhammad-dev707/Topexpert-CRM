// «Guruhlar» tabi: talaba o'qiydigan guruhlar kartalari (fanlari, kunlari, holati, narxi)
import { nameOf } from '@/shared/legacy';
import { Badge } from '@/shared/ui/Badge';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Empty } from '../../../../../components/Empty';
import { StBadge } from '../../../../../components/StBadge';
import { ENR_LABEL, fdate, groupPrice, groupSubjects, som, subOf, type Enr } from '../../../../../lib/core';

const row = 'my-1 flex justify-between text-subtle';

interface Props {
  groups: (Enr & { group: Record<string, any> })[];
  onStatus: (enrId: number) => void;
  onRemove: (enrId: number) => void;
}

export function GroupsTab({ groups, onStatus, onRemove }: Props) {
  if (!groups.length) return <Empty>Talaba hech qaysi guruhda emas</Empty>;
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3.5">
      {groups.map(e => {
        const subs = groupSubjects(e.groupId);
        return (
          <div key={e.id} className="rounded-stat border border-line p-3 text-field">
            <h5 className="m-0 mb-2 rounded-badge border border-chip-line p-1.5 text-center text-gcard font-medium">{e.group.name}</h5>
            <div className="my-1.5">
              <b className="text-small">Fanlari:</b>
              {subs.length ? subs.map(x => {
                const sb = x.split ? subOf(e, x.courseId) : '';
                const tid = x.split && sb === 'B' ? x.teacherIdB : x.teacherId;
                return (
                  <div key={x.id} className={row}>
                    <span>{sb ? `${nameOf('courses', x.courseId)} ` : nameOf('courses', x.courseId)}{sb && <Badge tone="pri">{`${sb} guruh`}</Badge>}</span>
                    <span>{nameOf('teachers', tid, 'fullname')}</span>
                  </div>
                );
              }) : <div className="text-muted">Fan biriktirilmagan</div>}
            </div>
            <div className={row}><span>Dars kunlari:</span><span>{(e.group.days || []).join(', ')}</span></div>
            <div className={row}><span>Yo'nalishi:</span><Badge>{nameOf('directions', e.group.directionId)}</Badge></div>
            <hr className="border-0 border-t border-line" />
            <div className={row}><span>Holati:</span><StBadge status={ENR_LABEL[e.status] || e.status} /></div>
            <div className={row}><span>Guruhga qo'shilgan sana:</span><span>{fdate(e.joinedAt)}</span></div>
            <div className={row}><span>Boshlanish sanasi:</span><span>{fdate(e.startDate)}</span></div>
            <div className={row}><span>Guruh narxi:</span><b>{som(groupPrice(e.group))}</b></div>
            <div className="mt-2 flex gap-1.5">
              <ButtonLink size="sm" className="flex-1 justify-center" href={`#/groups/${e.groupId}`}>Davomat & Baho</ButtonLink>
              <Button size="sm" onClick={() => onStatus(e.id)}>Holat</Button>
              <Button size="sm" icon="trash" onClick={() => onRemove(e.id)} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
