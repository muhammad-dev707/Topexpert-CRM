// Sertifikat faylini (rasm yoki PDF) oynada ko'rsatish
import { store } from '@/services/store';
import { viewFile } from '@/components/common/FileViewer';
import type { Certificate } from './types';

export function viewCertificate(certificate: Certificate | null | undefined) {
  const student = (store.data.students || []).find(s => Number(s.id) === Number(certificate?.studentId));
  return viewFile(certificate?.file, `Sertifikat${certificate?.number ? ' · ' + certificate.number : ''}${student ? ' — ' + String(student.fullname) : ''}`, 'sertifikat');
}
