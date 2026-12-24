// Profil va hisob: shaxsiy ma'lumotlar, profil rasmi, parolni o'zgartirish, zaxira nusxa (CEO)
import { useRef, useState, type ReactNode } from 'react';
import { api } from '@/services/api';
import { by, nameOf, store } from '@/services/store';
import { setHeaderAvatar } from '@/utils/helpers';
import { todayISO } from '@/utils/formatters';
import { toast } from '@/components/common/toast';
import { useRefresh } from '@/hooks/useRefresh';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { FormFields } from '@/components/common/form/FormFields';
import { controlClass } from '@/components/common/form/controls';
import { initialValues, readValues, type FieldDef } from '@/components/common/form/fields';
import { Icon } from '@/components/common/Icon';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';

type Rec = Record<string, any>;

const F: FieldDef[] = [
  { key: 'fullname', label: 'F.I.O', required: true, full: true, placeholder: 'Familiya Ism Otasining ismi' },
  { key: 'phone', label: 'Telefon raqam (login)', type: 'tel', required: true },
  { key: 'phone2', label: "Qo'shimcha telefon", type: 'tel' },
  { key: 'email', label: 'Email', type: 'email', full: true, placeholder: 'misol@gmail.com' },
];
const HINT = "Harf, raqam va belgilarni aralashtirsangiz, parol kuchliroq bo'ladi";
const LEVELS = ['', 'Zaif', "O'rtacha", 'Yaxshi', 'Kuchli'];
const BAR = ['w-0', 'w-1/4 bg-str-1', 'w-1/2 bg-str-2', 'w-3/4 bg-str-3', 'w-full bg-str-4'];
const strength = (p: string) => (!p ? 0 : Math.min(4, Number(p.length >= 6) + Number(p.length >= 10) + Number(/[A-Za-z]/.test(p) && /\d/.test(p)) + Number(/[^A-Za-z0-9]/.test(p) || (/[A-Z]/.test(p) && /[a-z]/.test(p)))));

const user = () => store.user as unknown as Rec;
const col = () => (user().isTeacher ? 'teachers' : 'workers');
// Server qaytargan foydalanuvchi va yozuvni keshga qo'yish
const applyProfile = (r: Rec, extra: Rec = {}) => {
  const { record, ...x } = r;
  store.user = { ...user(), ...x, ...extra } as typeof store.user;
  if (record) { const arr = (store.data[col()] || []) as Rec[]; const i = arr.findIndex(y => y.id === record.id); if (i >= 0) arr[i] = record; }
};

// Rasmni brauzerda 256x256 ga kesib-kichraytiradi (JPEG)
async function squareJpeg(f: File) {
  const url = URL.createObjectURL(f);
  const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Rasmni o'qib bo'lmadi")); i.src = url; });
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const s = Math.min(img.naturalWidth, img.naturalHeight);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N); URL.revokeObjectURL(url);
  return c.toDataURL('image/jpeg', 0.85);
}

function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="relative mb-1 block w-full text-field font-medium text-subtle">
      <input type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={placeholder} className={`${controlClass} w-full pr-10.5`} value={value} onChange={e => onChange(e.target.value)} />
      <button type="button" title="Ko'rsatish" onClick={() => setShow(s => !s)} className={`absolute top-1/2 right-1.5 grid -translate-y-1/2 cursor-pointer place-items-center border-0 bg-transparent p-1.5 ${show ? 'text-primary' : 'text-muted'}`}>
        <Icon name="eye" className="size-4.5 shrink-0" />
      </button>
    </label>
  );
}

const CardHead = ({ icon, children }: { icon: string; children: string }) => (
  <h4 className="m-0 mb-3.5 flex items-center gap-2 text-prof-h"><Icon name={icon} className="size-4.25 shrink-0 text-primary" />{` ${children}`}</h4>
);
const Foot = ({ children }: { children: ReactNode }) => <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">{children}</div>;

export function ProfilePage() {
  const refresh = useRefresh();
  const me = (): Rec => ({ ...((store.data[col()] || []) as Rec[]).find(x => x.id === user().id), ...user() });
  const isCeo = ((by('roles', user().roleId)?.permissions as string[]) || []).includes('ceo');
  const [values, setValues] = useState(() => initialValues(F, me()));
  const [np, setNp] = useState('');
  const [np2, setNp2] = useState('');
  const [busy, setBusy] = useState(false);
  const [bkBusy, setBkBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const u = me();
  const ini = String(u.fullname || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w: string) => w[0]).join('').toUpperCase();
  const role = user().isTeacher ? (u.position || "O'qituvchi") : (u.position || nameOf('roles', u.roleId) || 'Xodim');
  const sc = strength(np);
  // eski sahifa saqlangach butunlay qayta chizilardi: forma yangi qiymatlar bilan, parol maydonlari bo'sh
  const redraw = () => { setValues(initialValues(F, me())); setNp(''); setNp2(''); refresh(); };

  const saveAv = async (avatar: string) => { const r = await api<Rec>('/api/profile', 'POST', { avatar }); applyProfile(r, { avatar }); redraw(); setHeaderAvatar(); };
  const pickAvatar = async (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return toast('Faqat JPG, PNG yoki WEBP rasm tanlang', 'err');
    if (f.size > 15e6) return toast('Rasm juda katta (15 MB dan oshmasin)', 'err');
    try { await saveAv(await squareJpeg(f)); toast('Profil rasmi yangilandi', 'ok'); } catch (err) { toast((err as Error).message, 'err'); }
  };
  const dropAvatar = () => confirmDialog("Profil rasmini o'chirasizmi?", async () => { try { await saveAv(''); toast("Rasm o'chirildi", 'ok'); } catch (err) { toast((err as Error).message, 'err'); } }, "O'chirish");
  const saveInfo = async () => {
    setBusy(true);
    try {
      const d = readValues(F, values);
      applyProfile(await api<Rec>('/api/profile', 'POST', d));
      toast("Ma'lumotlar saqlandi", 'ok');
      redraw();
      document.querySelectorAll('[data-uname]').forEach(el => (el.textContent = user().fullname));
      setHeaderAvatar();
    } catch (err) { toast((err as Error).message, 'err'); }
    setBusy(false);
  };
  const savePassword = async () => {
    if (np.length < 6) return toast("Parol kamida 6 belgi bo'lsin", 'err');
    if (np !== np2) return toast('Parollar bir xil emas', 'err');
    try { await api('/api/password', 'POST', { self: true, password: np }); toast('Parol yangilandi', 'ok'); setNp(''); setNp2(''); } catch (err) { toast((err as Error).message, 'err'); }
  };
  // zaxira: sahifadan chiqmasdan (fetch + Blob) yuklanadi — ba'zi antiviruslar to'g'ridan-to'g'ri havolani to'sib qo'yadi
  const backup = async () => {
    setBkBusy(true);
    try {
      const r = await fetch('/api/export', { credentials: 'same-origin' });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Yuklab bo'lmadi");
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = `topex-zaxira-${todayISO()}.json`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast('Zaxira nusxa yuklab olindi', 'ok');
    } catch (err) { toast((err as Error).message, 'err'); }
    setBkBusy(false);
  };

  return (
    <>
      <PageHead title="Profil va hisob" />
      <div className="flex max-w-prof flex-col gap-4">
        <div className="flex items-center gap-4.5 rounded-card bg-linear-120/srgb from-prof-from to-white to-60% p-5.5 shadow-card">
          <div className="relative flex flex-none flex-col items-center gap-1.5">
            <div className="grid size-avatar flex-none place-items-center overflow-hidden rounded-full bg-linear-135/srgb from-primary to-prof-to text-avatar font-extrabold text-white shadow-avatar">
              {u.avatar ? <img src={u.avatar} alt="" className="block size-full rounded-full object-cover" /> : ini}
            </div>
            <button type="button" title="Rasmni o'zgartirish" aria-label="Profil rasmini o'zgartirish" onClick={() => file.current?.click()} className="absolute top-11.5 left-12 grid size-7 cursor-pointer place-items-center rounded-full border-2 border-white bg-primary p-0 text-white shadow-cam hover:brightness-110">
              <Icon name="camera" className="size-3.5 shrink-0" />
            </button>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; pickAvatar(f); }} />
            {u.avatar && <button type="button" onClick={dropAvatar} className="cursor-pointer border-0 bg-transparent p-0 text-tiny text-muted hover:text-bad hover:underline">Rasmni o'chirish</button>}
          </div>
          <div>
            <h3 className="m-0 mb-1.5 text-prof-name">{u.fullname || '—'}</h3>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <Badge tone="pri">{role}</Badge>
              {isCeo && <Badge tone="ok">To'liq huquq</Badge>}
              {/* filial nomi (u.branch — { id, name } obyekt) */}
              {u.branch?.name && <Badge>{u.branch.name}</Badge>}
            </div>
            <div className="flex flex-wrap gap-4 text-body text-muted">
              <span className="inline-flex items-center gap-1.5"><Icon name="phone" className="size-btn-icon shrink-0" />{` ${u.phone || '—'}`}</span>
              {u.email && <span className="inline-flex items-center gap-1.5"><Icon name="mail" className="size-btn-icon shrink-0" />{` ${u.email}`}</span>}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-[1.2fr_1fr] items-start gap-4 max-prof:grid-cols-1">
          <Card>
            <CardHead icon="user">Shaxsiy ma'lumotlar</CardHead>
            <FormFields fields={F} values={values} onChange={setValues} />
            <Foot>
              <small className="text-muted">Telefon raqam — tizimga kirish logini. O'zgartirsangiz, keyingi safar yangi raqam bilan kirasiz.</small>
              <Button variant="primary" icon="check" disabled={busy} onClick={saveInfo}>Saqlash</Button>
            </Foot>
          </Card>
          <div className="flex flex-col gap-3">
            {user().isTeacher ? (
              <Card>
                <CardHead icon="lock">Xavfsizlik</CardHead>
                <p className="m-0 text-body text-muted">Parolni faqat administrator o'zgartiradi. Parolni unutsangiz yoki almashtirmoqchi bo'lsangiz, O'quv bo'limiga murojaat qiling.</p>
              </Card>
            ) : (
            <Card>
              <CardHead icon="lock">Xavfsizlik — parolni o'zgartirish</CardHead>
              <div>
                <label className="mb-1 block text-field font-medium text-subtle">Yangi parol</label>
                <PasswordInput value={np} onChange={setNp} placeholder="Kamida 6 belgi" />
              </div>
              <div className="mt-2.5">
                <label className="mb-1 block text-field font-medium text-subtle">Yangi parolni takrorlang</label>
                <PasswordInput value={np2} onChange={setNp2} placeholder="Yana bir marta" />
              </div>
              <div className="mt-3 mb-1.5 h-1.5 overflow-hidden rounded-sm bg-line"><i className={`block h-full transition-[width,background] duration-200 ease-[ease] ${BAR[sc]}`} /></div>
              <small className="text-muted">{np ? `Parol kuchi: ${LEVELS[sc]}` : HINT}</small>
              <Foot>
                <span />
                <Button variant="primary" icon="lock" onClick={savePassword}>Parolni yangilash</Button>
              </Foot>
            </Card>
            )}
            {isCeo && (
              <Card>
                <CardHead icon="download">Zaxira nusxa</CardHead>
                <p className="m-0 mb-2.5 text-body text-muted">Barcha ma'lumotlarni bitta faylga (JSON) yuklab oling va xavfsiz joyda saqlang.</p>
                <Button icon="download" disabled={bkBusy} onClick={backup}>Zaxira nusxani yuklab olish</Button>
              </Card>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
