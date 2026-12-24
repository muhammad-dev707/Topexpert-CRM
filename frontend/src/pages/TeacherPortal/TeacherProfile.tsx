// O'qituvchi kabineti — Profil: o'z profilini tahrirlash (F.I.O, telefon, rasm) va CEO o'qituvchi kartasida
// kiritgan barcha ma'lumotlar (faqat ko'rish): ko'rsatkichlar, shaxsiy va xodim ma'lumotlari, hujjatlar, guruhlar, ish haqi.
import { nameOf, store } from '@/services/store';
import { fdate, money } from '@/utils/formatters';
import type { Teacher } from '@/utils/types';
import { KeyValue } from '@/components/common/KeyValue';
import { Badge } from '@/components/common/Badge';
import { ProfilePage } from '@/pages/Settings/Profile/ProfilePage';
import { TeacherDocs } from '@/pages/HR/Teachers/components/TeacherDocs';
import { salaryText, teacherBranch } from '@/pages/HR/Teachers/teachers.logic';
import { Empty, panel, Stat } from './components/ui';
import { attOf, attPct, avg, fmtAvg, fmtPct, gradesOf, groupCode, me, myGroups, mySubjects, studentsOf, type Rec } from './teacher.logic';

const v = (x: unknown) => (x == null || x === '' ? '—' : String(x));

function Section({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${panel} p-4 ${className}`}>
      <h3 className="m-0 mb-1 text-heading text-head">{title}</h3>
      {children}
    </section>
  );
}

export function TeacherProfile() {
  const t = ((store.data.teachers || []) as Rec[]).find(x => x.id === me().id) as (Teacher & Rec) | undefined;
  const groups = myGroups();
  const students = new Set(groups.flatMap(g => studentsOf(g.id).map(s => s.id))).size;
  const allAtt = groups.flatMap(g => attOf(g.id));
  const allGr = groups.flatMap(g => gradesOf(g.id));
  const salaries = ((store.data as unknown as Record<string, Rec[]>).salaries || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const paid = salaries.reduce((n, s) => n + (Number(s.amount) || 0), 0);

  return (
    <>
      <ProfilePage />
      <div className="mt-6 flex max-w-prof flex-col gap-4">
        <div>
          <h2 className="m-0 text-title text-head">Mening ma'lumotlarim</h2>
          <small className="text-muted">Bu ma'lumotlarni O'quv bo'limi kiritadi. Xato bo'lsa, administratorga ayting.</small>
        </div>
        <div className="grid grid-cols-4 gap-3.5 max-lg:grid-cols-2">
          <Stat label="O'quvchilar" value={students} />
          <Stat label="Guruhlar" value={groups.length} />
          <Stat label="Davomat" value={fmtPct(attPct(allAtt))} />
          <Stat label="O'rtacha baho" value={fmtAvg(avg(allGr.map(g => Number(g.grade)).filter(Boolean)))} />
        </div>
        {t && (
          <div className="grid grid-cols-2 items-start gap-4 max-split:grid-cols-1">
            <Section title="Shaxsiy ma'lumotlar">
              <KeyValue items={[
                { label: 'Familiya', value: v(t.lastName) },
                { label: 'Ism', value: v(t.firstName) },
                { label: 'Otasining ismi', value: v(t.middleName) },
                { label: "Tug'ilgan sana", value: fdate(t.birth) },
                { label: 'Jinsi', value: v(t.gender) },
                { label: 'PINFL', value: v(t.pinfl) },
                { label: 'Passport', value: v(t.passport) },
                { label: 'Millati', value: v(t.nation) },
                { label: 'Fuqarolik', value: v(t.citizenship) },
                { label: 'Viloyat', value: v(t.region) },
                { label: 'Tuman', value: v(t.district) },
                { label: 'Mahalla', value: v(t.mahalla) },
                { label: 'Doimiy manzil', value: v(t.address) },
                { label: 'Hozirgi manzil', value: v(t.currentAddress) },
              ]} />
            </Section>
            <Section title="Xodim ma'lumotlari">
              <KeyValue items={[
                { label: 'Telefon raqam', value: v(t.phone), valueClassName: 'text-primary' },
                { label: "Qo'shimcha telefon", value: v(t.phone2) },
                { label: 'Filial', value: v(teacherBranch(t)) },
                { label: "Bo'limi", value: v(t.department) },
                { label: 'Lavozimi', value: v(t.position || "O'qituvchi") },
                { label: 'Mehnat shakli', value: v(t.workForm) },
                { label: 'Mehnat stavkasi', value: v(t.rate) },
                { label: 'Maosh', value: t.salary ? salaryText(t) : '—' },
                { label: 'Telegram chat ID', value: v(t.tgChatId) },
              ]} />
            </Section>
          </div>
        )}
        {t && <Section title="Diplom va sertifikat"><div className="mt-2"><TeacherDocs teacher={t} /></div></Section>}
        <section className={`${panel} overflow-x-auto`}>
          <h3 className="m-0 border-b border-line px-4 py-3 text-heading text-head">{`Mening guruhlarim (${groups.length})`}</h3>
          {groups.length ? (
            <table className="w-full min-w-[620px] border-collapse">
              <thead><tr>{['Guruh', "Yo'nalish", 'Fanlarim', "O'quvchi", 'Davomat', "O'rtacha"].map(h => <th key={h} className="border-b border-line px-4 py-2 text-left text-label font-medium text-muted">{h}</th>)}</tr></thead>
              <tbody>
                {groups.map(g => (
                  <tr key={g.id}>
                    <td className="border-b border-row-line px-4 py-2.5"><a href={`#/teacher/journal/${g.id}`} className="text-body font-semibold text-head no-underline hover:text-primary">{groupCode(g.id)}</a></td>
                    <td className="border-b border-row-line px-4 text-body">{nameOf('directions', g.directionId) || '—'}</td>
                    <td className="border-b border-row-line px-4">{mySubjects(g.id).map(s => <Badge key={s.key} tone="pri" className="mr-1">{s.label}</Badge>)}</td>
                    <td className="border-b border-row-line px-4 text-body">{studentsOf(g.id).length}</td>
                    <td className="border-b border-row-line px-4 text-body">{fmtPct(attPct(attOf(g.id)))}</td>
                    <td className="border-b border-row-line px-4 text-body font-bold">{fmtAvg(avg(gradesOf(g.id).map(x => Number(x.grade)).filter(Boolean)))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>Sizga hali guruh biriktirilmagan. Guruh biriktirilgach shu yerda va boshqa bo'limlarda ko'rinadi.</Empty>}
        </section>
        <section className={`${panel} overflow-x-auto`}>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="m-0 text-heading text-head">To'langan ish haqi</h3>
            <small className="text-muted">{`Jami: ${money(paid)} so'm`}</small>
          </div>
          {salaries.length ? (
            <table className="w-full border-collapse">
              <thead><tr>{['Sana', 'Summa', 'Usul', 'Izoh'].map(h => <th key={h} className="border-b border-line px-4 py-2 text-left text-label font-medium text-muted">{h}</th>)}</tr></thead>
              <tbody>
                {salaries.map(s => (
                  <tr key={s.id}>
                    <td className="border-b border-row-line px-4 py-2 text-body">{fdate(s.date)}</td>
                    <td className="border-b border-row-line px-4 text-body font-semibold">{money(s.amount)}</td>
                    <td className="border-b border-row-line px-4 text-body">{nameOf('paymentTypes', s.methodId) || '—'}</td>
                    <td className="border-b border-row-line px-4 text-small text-muted">{s.note || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>Hali ish haqi to'lanmagan</Empty>}
        </section>
      </div>
    </>
  );
}
