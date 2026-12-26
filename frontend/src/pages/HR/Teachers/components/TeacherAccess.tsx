// «Kabinet» tabi: o'qituvchining shaxsiy kabinetiga kirishi — login (telefon raqami) va parol.
// Parolni faqat CEO qo'yadi / almashtiradi / kirishni o'chiradi. O'qituvchi shu telefon va parol bilan
// kirish sahifasidan kiradi va o'z kabinetiga tushadi.
import { useState } from 'react';
import { api } from '@/services/api';
import { putLocal, store } from '@/services/store';
import type { Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Icon } from '@/components/common/Icon';
import { controlClass } from '@/components/common/form/controls';
import { toast } from '@/components/common/toast';

type T = Teacher & { hasPassword?: boolean; pwVisible?: boolean };
const digits = (p: unknown) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 9 ? '998' + d : d; };
// o'xshash belgilarsiz (0/O, 1/l) 8 belgili parol
const genPassword = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint32Array(8)); return Array.from(r, n => a[n % a.length]).join(''); };

function Row({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-soft-2 text-primary"><Icon name={icon} className="size-4" /></span>
      <span className="w-20 shrink-0 text-muted">{label}</span>
      <span className="min-w-0 flex-1 font-semibold">{children}</span>
    </div>
  );
}

export function TeacherAccess({ teacher: t, onChange }: { teacher: T; onChange: () => void }) {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  // Saqlangan parolni ko'rish (faqat CEO; server har safar audit jurnaliga yozadi)
  const [seen, setSeen] = useState<string | null>(null);
  const reveal = async () => {
    if (seen != null) return setSeen(null);
    try { const r = await api<{ password: string }>('/api/password', 'POST', { col: 'teachers', id: t.id, reveal: true }); setSeen(r.password); }
    catch (e) { toast((e as Error).message, 'err'); }
  };
  const ceo = !!store.user?.ceo;
  const phone = digits(t.phone);
  // kirish telefon bo'yicha: raqam boshqa xodim yoki o'qituvchida ham bo'lsa — o'sha hisob ochilishi mumkin
  const clash = phone.length === 12 && [...(store.data.workers || []), ...store.data.teachers.filter(x => x.id !== t.id)].some(x => digits((x as { phone?: string }).phone) === phone);

  const mark = (hasPassword: boolean) => { putLocal('teachers', { ...t, hasPassword, pwVisible: hasPassword }); onChange(); };
  const savePw = async () => {
    if (pw.length < 6) return toast("Parol kamida 6 belgidan iborat bo'lsin", 'err');
    setBusy(true);
    try { await api('/api/password', 'POST', { col: 'teachers', id: t.id, password: pw }); setPw(''); setShow(false); setSeen(null); toast(t.hasPassword ? 'Parol almashtirildi' : 'Kabinetga kirish ochildi', 'ok'); mark(true); }
    catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };
  const revoke = async () => {
    if (!confirm(`${t.fullname} kabinetga kira olmaydigan bo'ladi. Davom etasizmi?`)) return;
    setBusy(true);
    try { await api('/api/password', 'POST', { col: 'teachers', id: t.id, revoke: true }); toast("Kirish o'chirildi", 'ok'); mark(false); }
    catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };

  return (
    <div className="grid grid-cols-2 gap-3.5 max-split:grid-cols-1">
      <Card flat>
        <div className="mb-1 flex items-center justify-between gap-2">
          <CardTitle>Kabinetga kirish</CardTitle>
          {t.hasPassword ? <Badge tone="ok">Kirish ochiq</Badge> : <Badge>Kirish yo'q</Badge>}
        </div>
        <Row icon="phone" label="Login">{t.phone ? <span className="text-primary">{t.phone}</span> : <span className="text-bad">Telefon raqam kiritilmagan</span>}</Row>
        <Row icon="lock" label="Parol">
          {!t.hasPassword ? <span className="font-normal text-muted">qo'yilmagan</span> : (
            <span className="flex items-center gap-2">
              <span className={seen != null ? 'font-mono tracking-wide select-all' : ''}>{seen ?? '••••••••'}</span>
              {ceo && (
                <button
                  type="button" onClick={reveal}
                  title={seen != null ? 'Parolni yashirish' : "Parolni ko'rsatish"} aria-label={seen != null ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className={`grid cursor-pointer place-items-center rounded-control border-0 bg-transparent p-1 hover:bg-soft hover:text-primary ${seen != null ? 'text-primary' : 'text-muted'}`}
                ><Icon name={seen != null ? 'eyeOff' : 'eye'} className="size-4.5" /></button>
              )}
              {ceo && t.pwVisible === false && seen == null && <small className="font-normal text-muted">(eski parol — yangisini qo'ysangiz ko'rinadi)</small>}
            </span>
          )}
        </Row>

        {clash && (
          <p className="m-0 mt-2.5 flex items-start gap-2 rounded-stat bg-sheet-warn p-2.5 text-body text-bad">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
            Bu telefon raqam boshqa xodim yoki o'qituvchida ham bor. Parol qo'yishdan oldin o'qituvchiga alohida raqam bering («Tahrirlash»).
          </p>
        )}

        {ceo && t.phone ? (
          <div className="mt-3.5">
            <label htmlFor="tch-pw" className="mb-1.5 block text-field font-semibold text-subtle">{t.hasPassword ? 'Yangi parol' : 'Parol'}</label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1 basis-56">
                <input
                  id="tch-pw"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Kamida 6 belgi"
                  value={pw}
                  onChange={e => setPw(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') savePw(); }}
                  className={`${controlClass} w-full pr-10.5`}
                />
                <button
                  type="button"
                  title={show ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  aria-label={show ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  onClick={() => setShow(s => !s)}
                  className={`absolute top-1/2 right-1.5 grid -translate-y-1/2 cursor-pointer place-items-center border-0 bg-transparent p-1.5 ${show ? 'text-primary' : 'text-muted'} hover:text-primary`}
                >
                  <Icon name={show ? 'eyeOff' : 'eye'} className="size-4.5" />
                </button>
              </div>
              <Button icon="refresh" onClick={() => { setPw(genPassword()); setShow(true); }}>Parol yaratish</Button>
            </div>
            <small className="mt-1.5 block text-muted">Parolni o'qituvchiga ayting. Saqlangach u faqat shu parol bilan kiradi.</small>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <Button variant="primary" icon="check" disabled={busy || !pw} onClick={savePw}>{t.hasPassword ? 'Parolni saqlash' : 'Kirishni ochish'}</Button>
              {t.hasPassword && <Button variant="danger" disabled={busy} onClick={revoke}>{"Kirishni o'chirish"}</Button>}
            </div>
          </div>
        ) : (
          <p className="m-0 mt-3 text-body text-muted">{!t.phone ? "Avval «Tahrirlash» orqali telefon raqam kiriting." : "Parolni faqat Super admin qo'yadi."}</p>
        )}
      </Card>

      <Card flat>
        <CardTitle>O'qituvchi qanday kiradi</CardTitle>
        <ol className="m-0 mt-2.5 grid gap-3 pl-0 text-body [counter-reset:s] [&>li]:flex [&>li]:list-none [&>li]:items-start [&>li]:gap-2.5">
          {[
            <>Saytni ochadi: <b>{location.host}</b></>,
            <>Telefon raqam maydoniga <b>{t.phone || 'o\'z raqamini'}</b> yozadi</>,
            <>Siz bergan parolni kiritib, <b>«Kirish»</b> ni bosadi</>,
            <>Unga faqat <b>O'qituvchi kabineti</b> ochiladi: o'z guruhlari, davomat va baholar. Moliya va boshqa bo'limlar ko'rinmaydi.</>,
          ].map((x, i) => (
            <li key={i}>
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-tiny font-bold text-white">{i + 1}</span>
              <span className="pt-0.5">{x}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
