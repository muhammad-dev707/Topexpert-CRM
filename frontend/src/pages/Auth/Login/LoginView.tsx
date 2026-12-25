// Kirish oynasi: telefon + parol (production'da parol majburiy; lokal serverda bo'sh qoldirilsa ham kiradi)
import { Fragment, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { load, store, type CurrentUser } from '@/services/store';
import { toast } from '@/components/common/toast';
import { Icon } from '@/components/common/Icon';
import { openDialog } from '@/components/common/Modal';
import { ForgotPasswordModal } from './ForgotPasswordModal';

const field = 'mb-6 flex cursor-text items-center gap-3 border-b-[1.5px] border-login-line px-0.5 py-1.5 focus-within:border-white focus-within:shadow-login-field';
const fieldIcon = 'size-4.5 shrink-0 align-[-0.2em] text-white opacity-90';
const input = 'min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 py-2 text-login-input tracking-login-input text-white shadow-none outline-0 placeholder:text-login-placeholder autofill:transition-[background-color] autofill:duration-[9999s] autofill:[-webkit-text-fill-color:#fff]';
const blob = 'pointer-events-none absolute rounded-circle opacity-55 blur-login-blob';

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
    // ogohlantirish har tugma/yozuvda tekshiriladi (input hodisasida Caps Lock holati yo'q — eski xatti-harakat)
    const el = pw.current!;
    const check = (e: Event) => setWarn(warnings(el.value, e));
    for (const t of ['input', 'keyup', 'keydown']) el.addEventListener(t, check);
    return () => { for (const t of ['input', 'keyup', 'keydown']) el.removeEventListener(t, check); };
  }, []);

  const go = async () => {
    setBusy(true);
    try {
      store.user = await api<CurrentUser>('/api/login', 'POST', { phone: phone.current!.value, password: pw.current!.value, remember: remember.current!.checked });
      // to'liq ma'lumot (CEO belgisi, rasm, filial) — sahifa yangilanmasa ham to'g'ri bo'lishi uchun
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
  const forgot = () => openDialog(close => <ForgotPasswordModal onClose={close} />);

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-login-bg bg-(image:--login-backdrop) p-6">
      <i className={`${blob} -top-20 left-blob-x size-105 bg-login-blob-1`} />
      <i className={`${blob} -right-15 -bottom-35 size-120 bg-login-blob-2`} />
      <i className={`${blob} top-blob-y -left-30 size-90 bg-login-blob-3`} />
      <div className="relative w-login-card rounded-login-card border border-login-card-line bg-(image:--login-card-bg) px-9 pt-11 pb-9.5 text-white shadow-login-card backdrop-blur-login max-login:rounded-login-card-sm max-login:px-6 max-login:pt-9 max-login:pb-7.5">
        <div className="mx-auto mb-4 size-27 rounded-login-logo bg-login-glass p-1.25 shadow-login-logo">
          <img src="/img/tt-logo.jpg" alt="Tashkent Topexpert Technikum" draggable="false" className="block size-full rounded-login-img object-cover" />
        </div>
        <div className="mb-6.5 text-center text-body tracking-login-title text-login-title">Tashkent Topexpert Technikum</div>
        <label className={field}>
          <Icon name="phone" className={fieldIcon} />
          <input
            id="lp" ref={phone} name="phone" type="tel" autoComplete="username" placeholder="Telefon raqam" className={input}
            onKeyDown={e => { if (e.key === 'Enter') pw.current?.focus(); }}
          />
        </label>
        <label className={field}>
          <Icon name="lock" className={fieldIcon} />
          <input
            id="lw" ref={pw} name="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Parol" className={input}
            onKeyDown={e => { if (e.key === 'Enter') go(); }}
          />
          <button
            type="button" id="lws" title={show ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            onClick={e => { e.preventDefault(); toggle(); }}
            className={`grid cursor-pointer place-items-center border-0 bg-transparent p-0.5 hover:text-white ${show ? 'text-white' : 'text-login-eye'}`}
          >
            <Icon name="eye" className="size-4.5 shrink-0 align-[-0.2em]" />
          </button>
        </label>
        <div id="lwarn" className={`mx-0 -mt-3.5 mb-3.5 rounded-pop bg-login-warn px-2.5 py-1.75 text-small text-login-warn-ink ${warn.length ? 'block' : 'hidden'}`}>
          {warn.map((m, i) => <Fragment key={i}>{i > 0 && <br />}{'⚠ ' + m}</Fragment>)}
        </div>
        <div className="-mx-2 -mt-1.5 mb-7.5 flex items-center justify-between gap-2.5 text-field max-login:mx-0 max-login:mb-6.5">
          <label className="flex cursor-pointer items-center gap-1.75 text-login-check">
            <input type="checkbox" id="lrem" ref={remember} defaultChecked className="m-0 size-3.5 accent-login-check-accent" /><span>Eslab qolish</span>
          </label>
          <a href="#" id="lforgot" onClick={e => { e.preventDefault(); forgot(); }} className="text-login-link italic no-underline hover:text-white hover:underline">Parolni unutdingizmi?</a>
        </div>
        <button
          id="lb" disabled={busy} onClick={go}
          className="-mx-3 block w-login-btn cursor-pointer rounded-login-btn border-0 bg-transparent bg-(image:--login-btn-bg) p-3.75 text-login-btn font-bold tracking-login-btn text-white shadow-login-btn [transition:filter_.15s,transform_.1s] hover:brightness-112 active:translate-y-px disabled:cursor-wait disabled:opacity-70 max-login:m-0 max-login:w-full"
        >
          {busy ? 'KIRILMOQDA...' : 'KIRISH'}
        </button>
      </div>
    </div>
  );
}
