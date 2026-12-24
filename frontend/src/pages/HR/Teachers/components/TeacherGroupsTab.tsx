// «Guruhlar» tab: o'qituvchi dars beradigan guruhlar va fanlari
import { money } from '@/utils/formatters';
import type { Group, Teacher } from '@/utils/types';
import { Tag } from '@/components/common/Badge';
import { DataTable, type Column } from '@/components/common/DataTable';
import { groupStudentCount, teacherSubjectsIn } from '../teachers.logic';

export function TeacherGroupsTab({ teacher: t, groups }: { teacher: Teacher; groups: Group[] }) {
  const cols: Column<Group>[] = [
    { label: 'Guruh', render: g => <a href={`#/groups/${g.id}`}>{g.name}</a> },
    {
      label: 'Dars beradigan fanlari',
      render: g => {
        const subjects = teacherSubjectsIn(t, g);
        if (subjects.length) return subjects.map(s => <Tag key={s}>{s}</Tag>);
        return g.teacherId === t.id ? <span className="text-muted">Sinf rahbari</span> : '—';
      },
    },
    { label: 'Kunlar', render: g => (g.days || []).join(', ') },
    { label: "O'quvchilar", render: groupStudentCount },
    { label: 'Narx', num: true, render: g => money(g.price) },
  ];
  return <DataTable id="tg" cols={cols} rows={groups} rowKey={g => g.id} />;
}
