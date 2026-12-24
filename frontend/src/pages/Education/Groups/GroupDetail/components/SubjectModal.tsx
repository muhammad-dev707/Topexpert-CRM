// Guruhga fan biriktirish / fanni tahrirlash. A/B bo'linadigan fanda B guruh o'qituvchisi va chegara ball so'raladi.
import { useState } from 'react';
import { by, save } from '@/services/store';
import { toast } from '@/components/common/toast';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import { useFirstFocus } from '../../../components/FormModal';
import { balanceSubgroups, groupSubjects, type Rec } from '../../../lib/core';
import { salaryCats } from '../../../lib/actions';

const subjectFields = (): FieldDef[] => [
  { key: 'courseId', label: 'Fan', type: 'select', ref: 'courses', required: true },
  { key: 'salaryCategory', label: "Fan turi (o'qituvchi ish haqi tarifi uchun)", type: 'select', options: salaryCats(), required: true, placeholder: 'Fan turini tanlang' },
  { key: 'split', label: "O'quvchilar BILIMIGA qarab A va B guruhga bo'linadi (masalan: Matematika, Ingliz tili)", type: 'checkbox', full: true },
  { key: 'threshold', label: 'A guruh uchun chegara ball (0-100)', type: 'number', default: 60 },
  { key: 'teacherId', label: "Fan o'qituvchisi", type: 'select', ref: 'teachers', refLabel: 'fullname', required: true },
  { key: 'teacherIdB', label: "B guruh o'qituvchisi", type: 'select', ref: 'teachers', refLabel: 'fullname' },
];

// Eski yozuvda tur bo'lmasa — fanning avvalgi turi; fan tanlanganda tur bo'sh bo'lsa shu fanning avvalgi turi taklif qilinadi
const courseCat = (cid: unknown) => String(by<Rec>('courses', cid as number)?.salaryCategory || '');

interface Props { groupId: number; rec: Rec | Record<string, never>; after?: () => unknown; onClose: () => void }

function SubjectModalView({ groupId, rec, after, onClose }: Props) {
  const fields = subjectFields();
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, { ...rec, salaryCategory: rec.salaryCategory || courseCat(rec.courseId) }));
  const ref = useFirstFocus<HTMLDivElement>();
  const split = !!values.split;
  // A/B bo'lsa: B o'qituvchisi va chegara ko'rinadi, asosiy o'qituvchi — «A guruh o'qituvchisi»
  const shown = fields.map(f =>
    f.key === 'teacherId' && split ? { ...f, label: "A guruh o'qituvchisi" }
    : (f.key === 'teacherIdB' || f.key === 'threshold') ? { ...f, dependsOn: 'split', dependsValue: true as unknown as string }
    : f);
  const change = (next: FormValues) => setValues(next.courseId !== values.courseId && !next.salaryCategory ? { ...next, salaryCategory: courseCat(Number(next.courseId)) } : next);

  const submit = async () => {
    const d = readValues(fields, values);
    if (groupSubjects(groupId).some(x => x.courseId === d.courseId && x.id !== rec.id)) throw new Error('Bu fan guruhga allaqachon biriktirilgan');
    if (d.split && !d.teacherIdB) throw new Error("B guruh o'qituvchisini tanlang");
    if (!d.split) d.teacherIdB = null;
    const gr = by<Rec>('groups', groupId);
    await save('classSubjects', { ...rec, ...d, groupId, threshold: d.split ? (Number(d.threshold) || 60) : null, startDate: gr?.startDate || null, endDate: gr?.endDate || null });
    if (d.split) await balanceSubgroups(groupId); // bali bor o'quvchilar darajasiga qarab A/B ga joylanadi
    toast('Saqlandi', 'ok');
    await after?.();
  };

  return (
    <Modal title={rec.id ? 'Fanni tahrirlash' : 'Guruhga fan biriktirish'} size="sm" onClose={onClose} onOk={submit}>
      <div ref={ref} className="contents"><FormFields fields={shown} values={values} onChange={change} /></div>
    </Modal>
  );
}

export function subjectModal({ groupId, rec = {}, after }: { groupId: number; rec?: Rec | Record<string, never>; after?: () => unknown }) {
  openDialog(close => <SubjectModalView groupId={groupId} rec={rec} after={after} onClose={close} />);
}
