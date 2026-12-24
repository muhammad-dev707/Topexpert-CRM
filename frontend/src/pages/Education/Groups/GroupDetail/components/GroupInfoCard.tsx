// Guruh kartasi (chap ustun): ma'lumotlari, o'quvchilar ro'yxati (rangli holat nuqtasi bilan) va amallar
import { nameOf } from '@/services/store';
import { Tag } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { fdate, groupPrice, groupSubjects, som, type Enr, type Rec } from '../../../lib/core';
import { tgUrl } from '../../groups.logic';
import { btnTight, dotCls } from './ui';

// sinov — moviy, muzlatilgan — sariq, qarzdor — qizil, faol — yashil
const dot = (e: Enr) => (e.status === 'Sinov' ? 'bg-dot-trial' : e.status === 'Muzlatilgan' ? 'bg-dot-frozen' : e.student!.balance < 0 ? 'bg-dot-debt' : 'bg-dot-ok');
const LEGEND: [string, string][] = [['bg-dot-debt', 'Qarzdorlar'], ['bg-dot-trial', 'Sinov'], ['bg-dot-ok', 'Faol'], ['bg-dot-frozen', 'Muzlatilgan']];

interface Props {
  group: Rec;
  students: (Enr & { student: Rec })[];
  on: { edit: () => void; remove: (enrId: number) => void; add: () => void; sms: () => void; exportCsv: () => void };
}

export function GroupInfoCard({ group: g, students: sts, on }: Props) {
  const subs = groupSubjects(g.id);
  return (
    <Card>
      <div className="flex justify-between">
        <h3 className="text-heading">{g.name}</h3>
        <Button size="sm" icon="edit" onClick={on.edit} />
      </div>
      <div className="mt-2 text-body leading-info">
        <div><b>Yo'nalish:</b>{` ${nameOf('directions', g.directionId)}`}</div>
        <div><b>To'lov (yo'nalish bo'yicha):</b>{` yiliga ${som(groupPrice(g) * 10)} · oyiga ${som(groupPrice(g))}`}</div>
        <div><b>Fanlar:</b>{subs.length ? <>{' '}{subs.map(x => <Tag key={x.id}>{`${nameOf('courses', x.courseId)}${x.split ? ' (A/B)' : ''}`}</Tag>)}</> : ' —'}</div>
        <div><b>Boshlanish sanasi:</b>{` ${fdate(g.startDate)}`}</div>
        <div><b>Tugash sanasi:</b>{` ${fdate(g.endDate)}`}</div>
        {g.telegram && <div><b>Telegram guruhi:</b> <a href={tgUrl(g.telegram)} target="_blank">{g.telegram}</a></div>}
        <div><b>Dars kunlari:</b> {(g.days || []).map((d: string, i: number) => <span key={d}>{i ? ', ' : ''}<span className="text-info">{d}</span></span>)}</div>
      </div>
      <hr className="my-3 border-0 border-t border-line" />
      <div className="mb-2 flex flex-wrap gap-2.5 text-tiny">
        {LEGEND.map(([c, l]) => <span key={l}><i className={`${dotCls} ${c}`} />{l}</span>)}
      </div>
      {sts.length ? sts.map((e, i) => (
        <div key={e.id} className="flex items-center justify-between gap-2 py-1.25 text-field">
          <span className="min-w-0 flex-1">{`${i + 1} `}<i className={`${dotCls} ${dot(e)}`} /><a href={`#/students/${e.studentId}`}>{e.student.fullname}</a></span>
          <span className="flex items-center gap-1">
            <small className="whitespace-nowrap text-muted">{e.student.phone || ''}</small>
            <button type="button" className={btnTight('px-1.5 py-px')} onClick={() => on.remove(e.id)}><Icon name="x" className="size-btn-icon shrink-0" /></button>
          </span>
        </div>
      )) : <div className="text-muted">Talabalar yo'q</div>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Button size="sm" variant="primary" icon="plus" onClick={on.add}>Talaba qo'shish</Button>
        <Button size="sm" icon="mail" onClick={on.sms}>SMS</Button>
        <Button size="sm" icon="download" onClick={on.exportCsv}>Excel</Button>
      </div>
    </Card>
  );
}
