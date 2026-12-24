import { useEffect, useRef } from 'react';

// Eski modal() kabi: oyna ochilganda undagi birinchi maydonga fokus.
// Eski oynada qiymat HTML'dan kelgani uchun kursor matn boshida turardi — shu yerda ham boshiga qo'yiladi
export function useFirstFocus() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLInputElement>('input:not([type=hidden]),select,textarea');
    el?.focus();
    try { el?.setSelectionRange?.(0, 0); } catch { /* sana kabi maydonlarda tanlash yo'q */ }
  }, []);
  return ref;
}
