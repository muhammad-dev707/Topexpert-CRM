// «Tizimga kirish» kartasi: o'qituvchining logini (telefon raqami) va paroli.
// Parolni faqat CEO qo'yadi / almashtiradi / kirishni o'chiradi. O'qituvchi shu telefon va parol bilan
// kirish sahifasidan kiradi va o'z kabinetiga tushadi.
import { useState } from 'react';
import { api } from '@/services/api';
import { putLocal, store } from '@/services/store';
import type { Teacher } from '@/utils/types';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { KeyValue } from '@/components/common/KeyValue';
import { TextInput } from '@/components/common/form/controls';
import { toast } from '@/components/common/toast';

type T = Teacher & { hasPassword?: boolean };
const digits = (p: unknown) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 9 ? '998' + d : d; };

export function TeacherAccess({ teacher: t, onChange }: { teacher: T; onChange: () => void }) {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const ceo = !!store.user?.ceo;
  const phone = digits(t.phone);
  // kirish telefon bo'yicha: raqam boshqa xodim yoki o'qituvchida ham bo'lsa — o'sha hisob ochilishi mumkin
  const clash = phone.length === 12 && [...(store.data.workers || []), ...store.data.teachers.filter(x => x.id !== t.id)].some(x => digits((x as { phone?: string }).phone) === phone);

  const mark = (hasPassword: boolean) => { putLocal('teachers', { ...t, hasPassword }); onChange(); };
  const savePw = async () => {
    if (pw.length < 6) return toast("Parol kamida 6 belgidan iborat bo'lsin", 'err');
    setBusy(true);
    try { await api('/api/password', 'POST', { col: 'teachers', id: t.id, password: pw }); setPw(''); toast(t.hasPassword ? 'Parol almashtirildi' : 'Kirish ochildi', 'ok'); mark(true); }
    catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };
  const revoke = async () => {
    if (!confirm(`${t.fullname} tizimga kira olmaydigan bo'ladi. Davom etasizmi?`)) return;
    setBusy(true);
    try { await api('/api/password', 'POST', { col: 'teachers', id: t.id, revoke: true }); toast("Kirish o'chirildi", 'ok'); mark(false); }
    catch (e) { toast((e as Error).message, 'err'); }
    setBusy(false);
  };

  return (
    <Card flat>
      <div className="flex items-center justify-between gap-2">
        <CardTitle>Tizimga kirish</CardTitle>
        {t.hasPassword ? <Badge tone="ok">Kirish ochiq</Badge> : <Badge>Kirish yo'q</Badge>}
      </div>
      <KeyValue
        items={[
          { label: 'Login', value: t.phone || "Telefon raqam yo'q — avval tahrirlab raqam kiriting", valueClassName: t.phone ? 'text-primary' : 'text-bad' },
          { label: 'Parol', value: t.hasPassword ? '••••••' : "qo'yilmagan" },
        ]}
      />
      {clash && <p className="m-0 mb-2.5 text-body text-bad">Bu telefon raqam boshqa xodim yoki o'qituvchida ham bor — o'qituvchiga alohida raqam bering.</p>}
      {ceo && t.phone && (
        <div className="flex flex-wrap items-center gap-2">
          <TextInput
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={t.hasPassword ? 'Yangi parol' : 'Parol (kamida 6 belgi)'}
            value={pw}
            onChange={e => setPw(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') savePw(); }}
            className="max-w-60"
          />
          <Button size="sm" onClick={() => setShow(!show)}>{show ? 'Yashirish' : "Ko'rsatish"}</Button>
          <Button size="sm" variant="primary" disabled={busy} onClick={savePw}>{t.hasPassword ? 'Parolni almashtirish' : 'Kirish ochish'}</Button>
          {t.hasPassword && <Button size="sm" disabled={busy} variant="danger" onClick={revoke}>{"Kirishni o'chirish"}</Button>}
        </div>
      )}
      {!ceo && <p className="m-0 text-body text-muted">Parolni faqat CEO qo'yadi.</p>}
    </Card>
  );
}
