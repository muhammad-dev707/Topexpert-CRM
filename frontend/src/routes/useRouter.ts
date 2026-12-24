// Hash router (eski main.js route() bilan bir xil):
//  - #/login — kirish oynasi;
//  - foydalanuvchi bo'lmasa: /api/me, bo'lmasa parolsiz kirish (POST /api/login {}), bo'lmasa — #/login;
//  - kesh eskirgan bo'lsa yangilanadi (loadIfStale), qobiq hali chizilmagan bo'lsa chiziladi;
//  - sahifa funksiyasi #view ichiga chiziladi, xato bo'lsa «Xatolik» kartasi; oxirida sahifa tepasiga qaytiladi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from '@/services/api';
import { loadIfStale, store, type CurrentUser } from '@/services/store';
import { reactPage } from '@/utils/reactPage';
import { currentPath, match } from './routeTable';
import { RouteError } from './RouteError';

export type Mode = 'none' | 'login' | 'shell';

// o'qituvchi ochishi mumkin bo'lgan sahifalar
const TEACHER_PATHS = /^\/(teacher(\/[a-z]+(\/\d+)?)?|404)$/;

export function useRouter() {
  const [mode, setMode] = useState<Mode>('none');
  // qobiq qayta qurilishi (menyu qulflanganda) — kalit sifatida ishlatiladi
  const [build, setBuild] = useState(0);
  // faol sahifa (menyuda belgilash uchun)
  const [activePath, setActivePath] = useState('');
  const view = useRef<HTMLDivElement | null>(null);
  const rendering = useRef(0);

  // Qobiqni chizish (sinxron — keyin #view darhol mavjud bo'ladi)
  const shell = useCallback(() => {
    flushSync(() => { setMode('shell'); setBuild(b => b + 1); });
  }, []);

  const route = useCallback(async () => {
    const h = currentPath();
    if (h === '/login') { setMode('login'); return; }
    if (!store.user) {
      try { store.user = await api<CurrentUser>('/api/me'); }
      catch {
        try { store.user = await api<CurrentUser>('/api/login', 'POST', {}); }
        catch { location.hash = '#/login'; return; }
      }
    }
    // o'qituvchi — faqat o'z kabineti va guruh sahifalari
    if (store.user.isTeacher && !TEACHER_PATHS.test(h)) { location.replace('#/teacher'); return; }
    await loadIfStale(); // birinchi kirishda va har daqiqada bir marta yangilanadi; saqlashlar keshni o'zi yangilaydi
    if (!view.current?.isConnected) shell();
    const el = view.current;
    if (!el) return;
    const my = ++rendering.current;
    const m = match(h) || match('/404')!;
    flushSync(() => setActivePath(h));
    try { await m.fn(el, m.params); }
    catch (e) {
      if (my === rendering.current) reactPage(RouteError, { message: (e as Error).message })(el, {});
      console.error(e);
    }
    window.scrollTo(0, 0);
  }, [shell]);

  useEffect(() => {
    const onHash = () => {
      if (currentPath() !== '/login' && !view.current?.isConnected && store.user) shell();
      route();
    };
    window.addEventListener('hashchange', onHash);
    route();
    return () => window.removeEventListener('hashchange', onHash);
  }, [route, shell]);

  // Menyu qulflanganda/ochilganda: qobiq qaytadan quriladi va sahifa qayta chiziladi
  const rebuild = useCallback(() => { shell(); route(); }, [shell, route]);

  return { mode, build, activePath, view, route, rebuild };
}
