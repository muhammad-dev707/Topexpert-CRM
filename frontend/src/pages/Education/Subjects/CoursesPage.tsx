// Fanlar: qaysi guruhlarda o'tiladi, kim dars beradi, modullar
import { nameOf, store } from '@/services/store';
import { CrudPage, type CrudConfig } from '@/components/common/CrudPage';
import { indexCol, tags } from '@/components/common/cells';

const subjectsOf = (courseId: number) => (store.data.classSubjects || []).filter(x => x.courseId === courseId);

const cfg: CrudConfig = {
  id: 'courses', col: 'courses', title: 'Fanlar', addLabel: "Fan qo'shish", search: r => r.name,
  fields: [{ key: 'name', label: 'Fan nomi', required: true }, { key: 'modules', label: 'Modullar biriktirish', type: 'multi', ref: 'modules' }],
  cols: [
    indexCol,
    { label: 'Fan', key: 'name', sort: r => r.name },
    { label: 'Guruhlar', num: true, render: r => new Set(subjectsOf(r.id).map(x => x.groupId)).size },
    { label: "O'qituvchilar", render: r => tags([...new Set(subjectsOf(r.id).map(x => nameOf('teachers', x.teacherId, 'fullname')))]) },
    { label: 'Modullar', render: r => tags((r.modules || []).map((m: number) => nameOf('modules', m))) },
  ],
};

export const CoursesPage = () => <CrudPage cfg={cfg} />;
