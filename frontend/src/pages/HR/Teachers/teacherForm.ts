// O'qituvchini qo'shish / tahrirlash oynasi (forma Xodimlar bilan umumiy: pages/HR/Staff)
import { editModal } from '@/components/common/form/EditModal';
import { staffPrefill, staffTransform } from '../Staff/staff';
import type { Teacher } from '@/utils/types';
import { teacherFields } from './teachers.logic';

export const ADD_LABEL = "Yangi o'qituvchi qo'shish";

export function openTeacherForm(rec: Partial<Teacher>, after: () => unknown) {
  editModal({
    col: 'teachers',
    title: rec.id ? 'Tahrirlash' : ADD_LABEL,
    fields: teacherFields(),
    rec: staffPrefill({ ...rec, password: '' }, 'teacher'),
    size: 'lg',
    transform: staffTransform,
    after,
  });
}
