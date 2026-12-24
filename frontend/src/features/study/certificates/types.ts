import type { BaseRecord, FileRef } from '@/shared/types';

// Sertifikat yozuvi (certificates kolleksiyasi)
export interface Certificate extends BaseRecord {
  studentId: number;
  groupId?: number | null;
  number?: string;
  date?: string;
  issuedAt?: string;
  validUntil?: string;
  course?: string;
  language?: string;
  level?: string;
  overall?: number | null;
  file?: FileRef | null;
}
