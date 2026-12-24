// «Asosiy» tab: shaxsiy ma'lumotlar va hujjatlar
import { fdate } from '@/utils/formatters';
import type { Teacher } from '@/utils/types';
import { Card, CardTitle } from '@/components/common/Card';
import { KeyValue } from '@/components/common/KeyValue';
import { salaryText, teacherBranch } from '../teachers.logic';
import { TeacherDocs } from './TeacherDocs';
import { TeacherAccess } from './TeacherAccess';

export function TeacherMainTab({ teacher: t, onChange }: { teacher: Teacher; onChange: () => void }) {
  return (
    <div className="grid grid-cols-2 gap-3.5 max-split:grid-cols-1">
      <Card flat>
        <CardTitle>Asosiy ma'lumotlar</CardTitle>
        <KeyValue
          items={[
            { label: 'Telefon raqam', value: t.phone || '—', valueClassName: 'text-primary' },
            { label: 'Filial', value: teacherBranch(t) },
            { label: "Tug'ilgan sana", value: fdate(t.birth) },
            { label: 'Jinsi', value: t.gender || '—' },
            { label: 'Maosh', value: salaryText(t) },
            { label: 'Izoh', value: t.note || '—' },
          ]}
        />
      </Card>
      <Card flat>
        <CardTitle>Diplom va sertifikat</CardTitle>
        <TeacherDocs teacher={t} />
      </Card>
      <TeacherAccess teacher={t} onChange={onChange} />
    </div>
  );
}
