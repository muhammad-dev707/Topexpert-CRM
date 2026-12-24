// Talaba kartasining chap qismi: ism, holat, akademik qarz / ta'til, balans, to'lov jadvali, ma'lumotlar va amallar
import { nameOf } from '@/services/store';
import { initials } from '@/utils/format';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { KeyValue } from '@/components/common/KeyValue';
import { StBadge } from '../../../components/StBadge';
import { fdate, isAcadDebt, money, studentStatus, type Rec } from '../../../lib/core';
import { PaySchedule } from './PaySchedule';

const tagCls = 'my-px mr-0.5 inline-block rounded-tag border border-tag-line bg-tag-bg px-1.75 py-px text-label text-tag';
const noteCard = 'mt-2.5 flex items-start gap-2 rounded-card p-2.5 text-body shadow-card';
const noteIcon = 'inline-flex h-4.5 w-4.5 flex-none';

export interface StudentActions {
  edit: () => void;
  sms: () => void;
  pay: () => void;
  discount: () => void;
  addGroup: () => void;
  trial: () => void;
  leave: () => void;
  leaveEnd: () => void;
  acad: () => void;
}

export function StudentCard({ student: s, groups, on }: { student: Rec; groups: Rec[]; on: StudentActions }) {
  const acad = isAcadDebt(s);
  const leave = s.leave && s.leave.orderNo ? s.leave : null;
  const addr = [s.region, s.district, s.mahalla && s.mahalla + ' MFY', s.address].filter(Boolean).join(', ');
  const cur = [s.curRegion, s.curDistrict, s.curAddress].filter(Boolean).join(', ');
  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="grid h-11.5 w-11.5 cursor-pointer place-items-center rounded-full bg-linear-135/srgb from-avatar-from to-avatar-to text-heading font-semibold text-white">{initials(s.fullname)}</div>
        <div>
          <h3 className="text-heading">{s.fullname}</h3>
          <small className="text-muted">{`ID: ${s.id}`}</small>{' '}
          <StBadge status={studentStatus(s.id, s)} />
          {acad && <>{' '}<StBadge status="Akademik qarzdor" /></>}
        </div>
      </div>
      {acad && (
        <div className={`${noteCard} bg-acad-bg`}>
          <span className={`${noteIcon} text-acad`}><Icon name="book" /></span>
          <span>
            {'Akademik qarzdorlik: '}
            <b>{(s.acadDebt.courses || []).map((c: number) => nameOf('courses', c)).join(', ')}</b>
            {s.acadDebt.note && <><br /><span className="text-muted">{s.acadDebt.note}</span></>}
            <br />
            <small className="text-muted">To'lov qarzdorligiga bog'liq emas</small>
          </span>
        </div>
      )}
      {leave && (
        <div className={`${noteCard} bg-leave-bg`}>
          <span className={`${noteIcon} text-leave`}><Icon name="fileText" /></span>
          <span>
            {'Akademik ta\'til: buyruq № '}
            <b>{leave.orderNo}</b>
            {`, ${fdate(leave.orderDate)}${leave.until ? ` — ${fdate(leave.until)} gacha` : ''}`}
            {leave.reason && <><br /><span className="text-muted">{leave.reason}</span></>}
          </span>
        </div>
      )}
      <div className="my-3 flex flex-wrap gap-1.5">
        <span className={`inline-block rounded-badge px-2 py-0.5 text-field font-medium ${s.balance < 0 ? 'bg-bad-l text-bad' : 'bg-ok-l text-ok'}`}>{`${money(s.balance)} balans (so'm)`}</span>
      </div>
      <PaySchedule student={s} groups={groups} />
      <KeyValue
        items={[
          { label: 'LC-UP guruh:', value: s.lcupGroup || '—' },
          { label: 'Ona telefoni:', value: s.motherPhone || '—' },
          { label: 'JSHSHIR:', value: s.pinfl || '—' },
          { label: 'Passport:', value: s.passport || '—' },
          { label: 'Telefon raqam:', value: s.phone || '—' },
          { label: 'Ota-ona telefoni:', value: s.parentPhone || '—' },
          { label: "Tug'ilgan sana:", value: fdate(s.birth) },
          { label: 'Jinsi:', value: s.gender || '—' },
          { label: 'Millati:', value: s.nation || '—' },
          { label: 'Manzil (hujjat):', value: addr || '—' },
          { label: 'Hozirgi manzil:', value: cur || '—' },
          { label: 'Bitirgan maktabi:', value: s.school || '—' },
          { label: 'Otasi:', value: s.father || '—' },
          { label: 'Onasi:', value: s.mother || '—' },
          { label: 'Telegram:', value: s.telegram || '—' },
          { label: "Talaba qo'shilgan:", value: fdate(s.createdAt) },
          { label: 'Teglar:', value: (s.tags || []).length ? (s.tags as number[]).map(t => <span key={t} className={tagCls}>{nameOf('tags', t)}</span>) : '—' },
          { label: 'Izoh:', value: s.note || '—' },
        ]}
      />
      <div className="mt-3.5 flex flex-wrap gap-2">
        <Button size="sm" icon="edit" onClick={on.edit}>Tahrirlash</Button>
        <Button size="sm" icon="mail" onClick={on.sms}>SMS</Button>
        <Button size="sm" variant="primary" icon="money" onClick={on.pay}>To'lov</Button>
        <Button size="sm" onClick={on.discount}>Chegirma</Button>
        <Button size="sm" icon="plus" onClick={on.addGroup}>Guruhga</Button>
        <Button size="sm" icon="plus" className="border-trial-line! text-trial!" onClick={on.trial}>Sinov darsiga</Button>
        {leave ? <Button size="sm" onClick={on.leaveEnd}>Ta'tildan qaytarish</Button> : <Button size="sm" className="text-leave!" onClick={on.leave}>Akademik ta'til (buyruq)</Button>}
        <Button size="sm" className="text-acad!" onClick={on.acad}>Akademik qarzdorlik</Button>
      </div>
    </Card>
  );
}
