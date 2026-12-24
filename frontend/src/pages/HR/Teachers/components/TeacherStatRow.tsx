// O'qituvchi ko'rsatkichlari; balans standart bo'yicha yashirin, ko'z belgisi bilan ochiladi
import { useState } from 'react';
import { money } from '@/utils/formatters';
import { Icon } from '@/components/common/Icon';
import { Stat, StatRow } from '@/components/common/Stat';
import type { TeacherStats } from '../teachers.logic';

export function TeacherStatRow({ stats, balance }: { stats: TeacherStats; balance: number }) {
  const [hidden, setHidden] = useState(true);
  return (
    <StatRow>
      <Stat label="O'quvchilar soni" value={stats.students} />
      <Stat label="Guruh" value={stats.groups} />
      <Stat label="Retention" value={`${stats.retention}%`} />
      <Stat label="Davomat" value={`${stats.attendance}%`} />
      <Stat label="O'rtacha baho" value={stats.avgGrade} />
      <Stat
        label="O'qituvchi balansi"
        value={hidden ? '••••••' : money(balance)}
        extra={
          <button
            type="button"
            onClick={() => setHidden(h => !h)}
            aria-label={hidden ? "Balansni ko'rsatish" : 'Balansni yashirish'}
            className="cursor-pointer border-none bg-transparent p-0 text-subtle hover:text-primary"
          >
            <Icon name="eye" className="size-4 align-[-0.2em]" />
          </button>
        }
      />
    </StatRow>
  );
}
