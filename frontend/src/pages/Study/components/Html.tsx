// Boshqa bo'limning HTML satr qaytaradigan yordamchisi natijasini o'zgarishsiz chiqarish (o'sha bo'lim React'ga o'tguncha).
// bind — chiqarilgandan keyin tugmalarni ulash uchun (har chizilishda qayta chaqiriladi).
import { useLayoutEffect, useRef } from 'react';

export function Html({ html, bind }: { html: string; bind?: (el: HTMLElement) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { if (ref.current && bind) bind(ref.current); });
  return <span ref={ref} className="contents" dangerouslySetInnerHTML={{ __html: html }} />;
}
