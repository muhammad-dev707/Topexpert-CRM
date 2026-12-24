// Filiallar ro'yxati: ochiq filial belgilanadi; boshqasini bosish yoki «O'tish →» — o'sha filialga o'tish
import type { Branch } from '@/services/store';
import { Badge } from '@/components/common/Badge';
import { Icon } from '@/components/common/Icon';

const ib = 'grid size-7.5 cursor-pointer place-items-center rounded-control border border-transparent bg-transparent text-hint transition-[background,color,border-color] duration-150 ease-side focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

interface Props {
  list: Branch[];
  curId: string;
  manage: boolean;
  go: (id: string) => void;
  rename: (id: string) => void;
  remove: (id: string) => void;
}

export function BranchList({ list, curId, manage, go, rename, remove }: Props) {
  return (
    <div className="flex max-h-70 flex-col gap-2 overflow-auto">
      {list.map((b, i) => {
        const on = b.id === curId, can = !on && b.id != null;
        return (
          <div
            key={i}
            onClick={can ? e => { if (!(e.target as Element).closest('[data-act]')) go(b.id!); } : undefined}
            className={`flex min-h-14 items-center gap-2.5 rounded-pop border px-3 py-2.5 transition-[border-color,box-shadow,background] duration-150 ease-side ${on ? 'border-primary bg-branch-current' : 'border-line bg-white'} ${can ? 'cursor-pointer hover:border-primary hover:shadow-branch' : ''}`}
          >
            <span className="grid size-7.5 place-items-center rounded-control bg-branch-ico text-primary"><Icon name="building" className="size-4 shrink-0 align-[-0.2em]" /></span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <b className="flex-1 font-semibold leading-branch">{b.name}</b>
              {b.main && <Badge tone="pri">Asosiy</Badge>}
            </div>
            {manage && !b.main && b.id && (
              <div data-act className="mr-0.5 flex gap-1 border-r border-line pr-2">
                <button type="button" onClick={() => rename(b.id!)} title="Nomini o'zgartirish" aria-label={`«${b.name}» nomini o'zgartirish`} className={`${ib} hover:border-branch-edit-line hover:bg-primary-l hover:text-primary`}>
                  <Icon name="edit" className="size-4 shrink-0 align-[-0.2em]" />
                </button>
                <button type="button" onClick={() => remove(b.id!)} title="Filialni o'chirish" aria-label={`«${b.name}» filialini o'chirish`} className={`${ib} hover:border-branch-del-line hover:bg-branch-del-bg hover:text-bad`}>
                  <Icon name="trash" className="size-4 shrink-0 align-[-0.2em]" />
                </button>
              </div>
            )}
            {on
              ? <Badge tone="ok">Hozir ochiq</Badge>
              : can && (
                <button type="button" onClick={e => { e.stopPropagation(); go(b.id!); }} title="Shu filialga o'tish" className="shrink-0 cursor-pointer whitespace-nowrap rounded-pill border border-branch-edit-line bg-primary-l px-3 py-1.5 text-field font-semibold text-primary transition-[background,color] duration-150 ease-side hover:border-primary hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  O'tish →
                </button>
              )}
          </div>
        );
      })}
    </div>
  );
}
