// Kirish oynasi: chapda ko'k panel (logo, nom, imkoniyatlar), o'ngda forma — telefon + parol.
// Production'da parol majburiy; lokal serverda bo'sh qoldirilsa ham kiradi.
import { Fragment, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { load, store, type CurrentUser } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Icon } from '@/components/common/Icon';

const label = 'mb-2 block text-body font-semibold text-head';
const field = 'flex h-12 items-center gap-2.5 rounded-login-field border border-login-field bg-card px-3.5 transition-[border-color,box-shadow] focus-within:border-login-brand focus-within:shadow-login-field';
const input = 'h-full min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-login-input text-head shadow-none outline-0 placeholder:text-faint focus:shadow-none autofill:shadow-[inset_0_0_0_40px_#fff] autofill:[-webkit-text-fill-color:var(--head)] focus:autofill:shadow-[inset_0_0_0_40px_#fff]';

const FEATURES: { icon: string; text: string }[] = [
  { icon: 'users', text: "Talabalar, guruhlar va davomat" },
  { icon: 'wallet', text: "To'lovlar, qarzdorlik va moliya" },
  { icon: 'calDays', text: 'Dars jadvali va elektron jurnal' },
  { icon: 'chart', text: 'Hisobotlar va statistika' },
];

// Parol yashirin yoziladi — klaviatura kirill (rus) tilida yoki Caps Lock yoqilgan bo'lsa ogohlantiramiz
function warnings(value: string, e?: Event) {
  const msgs: string[] = [];
  if (/[А-Яа-яЁёЎўҚқҒғҲҳ]/.test(value)) msgs.push("Parolda kirill harflari bor — klaviaturani ingliz (EN) tiliga o'tkazing (Alt+Shift yoki Win+Space)");
  if ((e as KeyboardEvent | undefined)?.getModifierState?.('CapsLock')) msgs.push('Caps Lock yoqilgan — katta harflar yozilyapti');
  return msgs;
}

export function LoginView({ onLoggedIn }: { onLoggedIn: () => void }) {
  const phone = useRef<HTMLInputElement>(null);
  const pw = useRef<HTMLInputElement>(null);
  const remember = useRef<HTMLInputElement>(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState<string[]>([]);

  useEffect(() => {
    phone.current?.focus();
    // ogohlantirish har tugma/yozuvda tekshiriladi (input hodisasida Caps Lock holati yo'q)
    const el = pw.current!;
    const check = (e: Event) => setWarn(warnings(el.value, e));
    for (const t of ['input', 'keyup', 'keydown']) el.addEventListener(t, check);
    return () => { for (const t of ['input', 'keyup', 'keydown']) el.removeEventListener(t, check); };
  }, []);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    try {
      store.user = await api<CurrentUser>('/api/login', 'POST', { phone: phone.current!.value, password: pw.current!.value, remember: remember.current!.checked });
      // to'liq ma'lumot (Super admin belgisi, rasm, filial) — sahifa yangilanmasa ham to'g'ri bo'lishi uchun
      try { store.user = await api<CurrentUser>('/api/me'); } catch { /* kirish javobidagi ma'lumot yetarli */ }
      await load();
      location.hash = '#/';
      onLoggedIn();
    } catch (e) {
      toast((e as Error).message, 'err');
      setBusy(false);
    }
  };

  const toggle = () => { setShow(s => !s); pw.current?.focus(); };

  return (
    <div className="flex min-h-screen bg-card max-login:flex-col">
      {/* Chap panel */}
      <aside className="relative flex w-login-panel shrink-0 flex-col overflow-hidden bg-(image:--login-panel-bg) px-14 py-12 text-white max-login:w-full max-login:px-6 max-login:py-7">
        <i className="pointer-events-none absolute inset-0 bg-(image:--login-grid) bg-size-[44px_44px] mask-[radial-gradient(ellipse_at_30%_40%,#000_0,transparent_75%)]" />
        <i className="pointer-events-none absolute -right-32 -bottom-32 size-96 rounded-circle border border-login-glass-line max-login:hidden" />
        <i className="pointer-events-none absolute -right-16 -bottom-16 size-64 rounded-circle border border-login-glass-line max-login:hidden" />

        <div className="relative flex flex-1 flex-col justify-center max-login:flex-row max-login:items-center max-login:gap-4">
          <img
            src="/img/tt-logo.jpg" alt="Tashkent Topexpert Technikum" draggable="false"
            className="mb-7 block size-16 rounded-login-logo object-cover shadow-login-logo ring-1 ring-login-glass-line max-login:mb-0 max-login:size-12"
          />
          <div>
            <h1 className="m-0 text-login-hero text-white leading-tight font-extrabold tracking-login-hero max-login:text-login-hero-sm">TOPEX TECHNIKUM</h1>
            <p className="mt-3 mb-0 max-w-sm text-section leading-relaxed text-login-panel-ink max-login:mt-1 max-login:text-body">
              Talabalar, to'lovlar, dars jadvali va hisobotlar bitta tizimda.
            </p>
          </div>
          <ul className="mt-10 mb-0 grid list-none gap-3 p-0 max-login:hidden">
            {FEATURES.map(f => (
              <li key={f.icon} className="flex items-center gap-3 text-body text-login-panel-ink">
                <span className="grid size-9 place-items-center rounded-icon border border-login-glass-line bg-login-glass text-white">
                  <Icon name={f.icon} className="size-4.5" />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative text-small text-login-panel-ink max-login:hidden">© {new Date().getFullYear()} Tashkent Topexpert Technikum</div>
      </aside>

      {/* Forma */}
      <main className="flex flex-1 items-center justify-center px-6 py-12 max-login:items-start max-login:py-9">
        <form className="w-full max-w-login-form" onSubmit={e => { e.preventDefault(); go(); }}>
          <h2 className="m-0 text-login-h font-bold text-head">Tizimga kirish</h2>
          <p className="mt-1.5 mb-8 text-body text-muted">Login va parolingizni kiriting</p>

          <label htmlFor="lp" className={label}>Login yoki telefon raqam</label>
          <div className={`${field} mb-5`}>
            <Icon name="phone" className="size-4.5 shrink-0 text-faint" />
            <input
              id="lp" ref={phone} name="phone" type="tel" autoComplete="username" placeholder="+998 90 000 00 00" className={input}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); pw.current?.focus(); } }}
            />
          </div>

          <label htmlFor="lw" className={label}>Parol</label>
          <div className={field}>
            <Icon name="lock" className="size-4.5 shrink-0 text-faint" />
            <input id="lw" ref={pw} name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" className={input} />
            <button
              type="button" id="lws" title={show ? 'Parolni yashirish' : "Parolni ko'rsatish"} onClick={toggle}
              className={`grid size-8 cursor-pointer place-items-center rounded-control border-0 bg-transparent p-0 hover:bg-soft ${show ? 'text-login-brand' : 'text-muted'}`}
            >
              <Icon name={show ? 'eyeOff' : 'eye'} className="size-4.5" />
            </button>
          </div>
          <div id="lwarn" className={`mt-2.5 rounded-control bg-login-warn px-3 py-2 text-small text-login-warn-ink ${warn.length ? 'block' : 'hidden'}`}>
            {warn.map((m, i) => <Fragment key={i}>{i > 0 && <br />}{'⚠ ' + m}</Fragment>)}
          </div>

          <label className="mt-5 mb-6 flex w-fit cursor-pointer items-center gap-2.5 text-body text-head select-none">
            <input type="checkbox" id="lrem" ref={remember} defaultChecked className="peer sr-only" />
            <span className="relative h-5 w-9 rounded-pill bg-login-field transition-colors peer-checked:bg-login-brand peer-focus-visible:shadow-login-field after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-circle after:bg-card after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" />
            Meni eslab qol
          </label>

          <button
            id="lb" type="submit" disabled={busy}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-login-field border-0 bg-login-brand text-tab font-semibold text-white shadow-login-btn transition-[background-color,transform] hover:bg-login-brand-d active:translate-y-px disabled:cursor-wait disabled:opacity-70"
          >
            {busy
              ? <><Icon name="refresh" className="size-4.5 animate-spin" />Kirilmoqda...</>
              : <><Icon name="logIn" className="size-4.5" />Kirish</>}
          </button>

          <p className="mt-5 mb-0 text-center text-small text-muted">Kirishda muammo bo'lsa, administratorga murojaat qiling</p>
        </form>
      </main>
    </div>
  );
}
