// Bazadagi yozuvlar turlari (server /api/all javobidagi kolleksiyalar). Faqat React sahifalar ishlatadigan maydonlar yozilgan;
// qolgan maydonlar ham saqlanadi — tahrirlashda yozuv to'liq qaytariladi.

export interface FileRef {
  name?: string;
  type?: string;
  data?: string;
  size?: number;
}

export interface BaseRecord {
  id: number;
  [key: string]: unknown;
}

export interface Teacher extends BaseRecord {
  fullname: string;
  phone?: string;
  phone2?: string;
  branch?: string;
  rate?: string;
  workForm?: string;
  salary?: number | string;
  salaryType?: string;
  birth?: string;
  gender?: string;
  note?: string;
  diplomaStatus?: string;
  diplomaFile?: FileRef | null;
  certificateStatus?: string;
  certificateFile?: FileRef | null;
}

export interface Worker extends BaseRecord {
  fullname: string;
  phone?: string;
}

export interface Group extends BaseRecord {
  name: string;
  teacherId?: number;
  days?: string[];
  price?: number;
  directionId?: number;
}

export interface Enrollment extends BaseRecord {
  studentId: number;
  groupId: number;
}

export interface Payment extends BaseRecord {
  groupId?: number;
  amount: number;
}

export interface Salary extends BaseRecord {
  ownerType: 'teacher' | 'worker';
  ownerId: number;
  amount: number;
  methodId?: number;
  date?: string;
  note?: string;
}

export interface ClassSubject extends BaseRecord {
  groupId: number;
  courseId: number;
  teacherId?: number;
  teacherIdB?: number;
  split?: boolean;
}

export interface Attendance extends BaseRecord {
  groupId: number;
  status?: string;
}

export interface Grade extends BaseRecord {
  groupId: number;
  grade?: number;
}

export interface Removal extends BaseRecord {
  groupId: number;
}

export interface Named extends BaseRecord {
  name: string;
}

export interface SmsTemplate extends BaseRecord {
  name: string;
  text: string;
}

export interface Role extends BaseRecord {
  name: string;
  department?: string;
}

// Sotuv bo'limi: lid va uning bo'limi (voronka bosqichi)
export interface Lid extends BaseRecord {
  name: string;
  phone?: string;
  stageId?: number;
  directionId?: number | null;
  assigneeId?: number;
  createdAt?: string;
  stageChangedAt?: string;
}

export interface Stage extends BaseRecord {
  name: string;
  order: number;
}

// Mahalliy kesh (services/store.ts dagi store.data)
export interface DataCache {
  teachers: Teacher[];
  workers: Worker[];
  groups: Group[];
  enrollments: Enrollment[];
  payments: Payment[];
  salaries: Salary[];
  classSubjects?: ClassSubject[];
  attendance: Attendance[];
  grades?: Grade[];
  removals: Removal[];
  paymentTypes: Named[];
  courses: Named[];
  smsTemplates: SmsTemplate[];
  roles?: Role[];
  lids: Lid[];
  stages: Stage[];
  [col: string]: BaseRecord[] | undefined;
}
