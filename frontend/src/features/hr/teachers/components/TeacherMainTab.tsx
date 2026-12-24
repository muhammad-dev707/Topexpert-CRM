// «Asosiy» tab: shaxsiy ma'lumotlar va hujjatlar
import { fdate } from '@/shared/legacy';
import type { Teacher } from '@/shared/types';
import { Card, CardTitle } from '@/shared/ui/Card';
import { KeyValue } from '@/shared/ui/KeyValue';
import { salaryText, teacherBranch } from '../teachers.logic';
import { TeacherDocs } from './TeacherDocs';

export function TeacherMainTab({ teacher: t }: { teacher: Teacher }) {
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
    </div>
  );
}
