// O'qituvchi kartasining yuqori qismi: orqaga, avatar, ism, amallar
import { smsModal } from '@/pages/Marketing/Sms/Send/SmsSendModal';
import { initials } from '@/utils/format';
import type { Teacher } from '@/utils/types';
import { Button, ButtonLink } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { teacherBranch } from '../teachers.logic';

interface Props {
  teacher: Teacher;
  students: number;
  onEdit: () => void;
  onPay: () => void;
}

export function TeacherHeader({ teacher: t, students, onEdit, onPay }: Props) {
  return (
    <Card className="mb-3.5 flex flex-wrap items-center gap-3.5">
      <ButtonLink size="round" href="#/teachers" aria-label="Orqaga"><Icon name="back" /></ButtonLink>
      <div className="grid size-10.5 shrink-0 place-items-center rounded-full bg-linear-135/srgb from-avatar-from to-avatar-to text-body font-semibold text-white">
        {initials(t.fullname)}
      </div>
      <div>
        <h3 className="m-0 text-heading text-head">{t.fullname}</h3>
        <small className="text-muted">{t.phone || ''} · {teacherBranch(t)} · Talabalar soni: {students}</small>
      </div>
      <div className="flex-1" />
      <Button size="sm" icon="edit" onClick={onEdit}>Tahrirlash</Button>
      <Button size="sm" icon="mail" onClick={() => smsModal([t])}>SMS</Button>
      <Button size="sm" variant="primary" icon="money" onClick={onPay}>Ish haqi to'lash</Button>
    </Card>
  );
}
