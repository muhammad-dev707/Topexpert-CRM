// O'qituvchi kabineti: o'qituvchi login-paroli bilan kirganda ochiladigan bosh sahifa.
// Hozircha: salomlashish va o'z guruhlari (guruhni bosib davomat/baholarga o'tiladi). Bo'lim keyin kengaytiriladi.
import { nameOf, store } from '@/services/store';
import { groupStudents, teacherGroupIds } from '@/utils/helpers';
import { Card, CardTitle } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';

export function TeacherHome() {
  const u = store.user;
  const ids = u ? teacherGroupIds(u.id) : new Set<number>();
  const groups = store.data.groups.filter(g => ids.has(g.id));
  return (
    <>
      <PageHead title="O'qituvchi kabineti" />
      <Card className="mb-3.5">
        <h3 className="m-0 mb-1 text-h3">{`Xush kelibsiz, ${u?.fullname || ''}!`}</h3>
        <p className="m-0 text-muted">Bu sizning shaxsiy kabinetingiz. Quyida o'zingiz dars beradigan guruhlar.</p>
      </Card>
      <Card>
        <CardTitle>{`Mening guruhlarim (${groups.length})`}</CardTitle>
        {groups.length ? (
          <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(var(--spacing-kpi),1fr))] gap-3">
            {groups.map(g => (
              <a key={g.id} href={`#/groups/${g.id}`} className="block rounded-card border border-line p-3.5 text-ink no-underline hover:border-primary">
                <b className="block">{g.name}</b>
                <small className="text-muted">{`${nameOf('directions', g.directionId)} · ${groupStudents(g.id).length} o'quvchi`}</small>
              </a>
            ))}
          </div>
        ) : <p className="m-0 mt-2 text-muted">Sizga hali guruh biriktirilmagan.</p>}
      </Card>
    </>
  );
}
