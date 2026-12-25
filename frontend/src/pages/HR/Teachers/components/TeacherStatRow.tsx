// O'qituvchi ko'rsatkichlari. Oxirgisi — joriy oy oyligi (ish haqi hisobidan: kechikish jarimasi va bonus/jarimalar bilan).
// Summa standart bo'yicha yashirin, ko'z belgisi bilan ochiladi.
import { useState } from 'react';
import { money, todayISO } from '@/utils/formatters';
import { store } from '@/services/store';
import { Icon } from '@/components/common/Icon';
import { Stat, StatRow } from '@/components/common/Stat';
import type { Payroll } from '@/pages/Finance/Salaries/payroll.logic';
import type { TeacherStats } from '../teachers.logic';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

// Shu oy uchun qo'lga tegadigan summa; hisob bo'lmasa — null
function monthSalary(teacherId: number, month: string): number | null {
  const p = ((store.data.payrolls || []) as Payroll[]).find(x => x.month === month);
  if (!p) return null;
  const row = (p.teachers || []).find(x => Number(x.teacherId) === Number(teacherId));
  if (row) return row.net ?? row.amount;
  const units = (p.units || []).filter(u => Number(u.teacherId) === Number(teacherId));
  return units.length ? units.reduce((s, u) => s + u.amount, 0) : 0;
}

export function TeacherStatRow({ stats, teacherId }: { stats: TeacherStats; teacherId: number }) {
  const [hidden, setHidden] = useState(true);
  const month = todayISO().slice(0, 7);
  const salary = monthSalary(teacherId, month);
  return (
    <StatRow>
      <Stat label="O'quvchilar soni" value={stats.students} />
      <Stat label="Guruh" value={stats.groups} />
      <Stat label="Retention" value={`${stats.retention}%`} />
      <Stat label="Davomat" value={`${stats.attendance}%`} />
      <Stat label="O'rtacha baho" value={stats.avgGrade} />
      <Stat
        label={`Oyligi (${MONTHS[Number(month.slice(5)) - 1]})`}
        value={salary == null ? '—' : hidden ? '••••••' : `${money(salary)} so'm`}
        extra={salary == null ? undefined : (
          <button
            type="button"
            onClick={() => setHidden(h => !h)}
            title={hidden ? "Oylikni ko'rsatish" : 'Oylikni yashirish'}
            aria-label={hidden ? "Oylikni ko'rsatish" : 'Oylikni yashirish'}
            className="cursor-pointer border-none bg-transparent p-0 text-subtle hover:text-primary"
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} className="size-4 align-[-0.2em]" />
          </button>
        )}
      />
    </StatRow>
  );
}
