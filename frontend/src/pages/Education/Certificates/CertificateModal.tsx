// Sertifikat qo'shish / tahrirlash oynasi (Sertifikatlar bo'limi va talaba sahifasidan ishlatiladi).
// Talaba tanlanganda uning telefoni va guruhi ko'rsatiladi; guruh birinchi yozilishidan olinadi.
import { useState } from 'react';
import { nameOf, save, store } from '@/services/store';
import { todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { FormFields } from '@/components/common/form/FormFields';
import { initialValues, readValues, type FieldDef, type FormValues } from '@/components/common/form/fields';
import { Modal, openDialog } from '@/components/common/Modal';
import type { Certificate } from './types';

export interface CertificateModalOptions {
  studentId?: number | null;
  certificate?: Certificate | null;
  after?: () => unknown;
}

const fieldsOf = (): FieldDef[] => [
  {
    key: 'studentId', label: 'Mos talaba', type: 'select', required: true, placeholder: 'Talabani tanlang',
    options: (store.data.students || []).slice().sort((a, b) => String(a.fullname).localeCompare(String(b.fullname))).map(s => ({ value: s.id, label: String(s.fullname) })),
  },
  { key: 'number', label: 'Sertifikat raqami', required: true },
  { key: 'date', label: 'Berilgan sana', type: 'date', required: true, default: todayISO() },
  { key: 'validUntil', label: 'Amal qilish muddati', type: 'date' },
  { key: 'course', label: "Yo'nalish / kurs" },
  { key: 'language', label: 'Chet tili' },
  { key: 'level', label: 'Daraja', placeholder: 'A1, A2, B1, B2, C1, C2' },
  { key: 'listening', label: 'Listening / Tinglash', type: 'number' },
  { key: 'reading', label: "Reading / O'qish", type: 'number' },
  { key: 'writing', label: 'Writing / Yozish', type: 'number' },
  { key: 'speaking', label: 'Speaking / Gapirish', type: 'number' },
  { key: 'overall', label: 'Umumiy ball', type: 'number' },
  { key: 'file', label: 'Sertifikat fayli', type: 'file', accept: '.pdf,.jpg,.jpeg,.png', full: true },
];

const firstEnrollment = (studentId: number) => store.data.enrollments.find(e => Number(e.studentId) === studentId);

// Tanlangan talaba: ism, telefon va guruh
function StudentDetails({ studentId }: { studentId: unknown }) {
  const student = (store.data.students || []).find(s => Number(s.id) === Number(studentId));
  if (!student) return null;
  return (
    <div className="col-span-full grid grid-cols-[minmax(0,1fr)_var(--spacing-cert-group)] gap-2.5 rounded-control border border-file-current bg-soft px-3 py-2.5">
      <div className="flex min-w-0 flex-col gap-0.75">
        <b className="text-body text-control">{String(student.fullname)}</b>
        <span className="text-small text-hint">{String(student.phone || 'Telefon yo‘q')}</span>
      </div>
      <div className="flex min-w-0 flex-col gap-0.75">
        <small className="text-micro text-faint">Guruh</small>
        <b className="text-body text-control">{nameOf('groups', firstEnrollment(student.id)?.groupId)}</b>
      </div>
    </div>
  );
}

function CertificateModal({ opts, onClose }: { opts: CertificateModalOptions; onClose: () => void }) {
  const { certificate, after } = opts;
  const [fields] = useState(fieldsOf);
  const initialStudent = Number(certificate?.studentId || opts.studentId) || '';
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, certificate || { studentId: initialStudent, date: todayISO() }));

  const submit = async () => {
    const d = readValues(fields, values);
    if (!String(d.number || '').trim()) throw new Error('Sertifikat raqami majburiy');
    if (d.validUntil && d.date && String(d.validUntil) < String(d.date)) throw new Error('Amal qilish muddati berilgan sanadan oldin bo‘lmasligi kerak');
    const studentId = Number(d.studentId);
    if (!studentId) throw new Error('Talabani tanlang');
    const enrollment = firstEnrollment(studentId);
    await save('certificates', { ...(certificate || {}), ...d, number: String(d.number).trim(), studentId, groupId: enrollment?.groupId || certificate?.groupId || null, issuedAt: d.date });
    toast(certificate ? 'Sertifikat yangilandi' : "Sertifikat qo'shildi", 'ok');
    onClose();
    await after?.();
    return false;
  };

  return (
    <Modal title={certificate ? 'Sertifikatni tahrirlash' : "Sertifikat qo'shish"} size="lg" onClose={onClose} onOk={submit}>
      <FormFields fields={fields} values={values} onChange={setValues} after={{ studentId: <StudentDetails studentId={values.studentId} /> }} autoFocus />
    </Modal>
  );
}

// Istalgan joydan (eski sahifalardan ham) ochish
export function certificateModal(opts: CertificateModalOptions = {}) {
  openDialog(close => <CertificateModal opts={opts} onClose={close} />);
}
