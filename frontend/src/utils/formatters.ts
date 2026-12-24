// Formatlash yordamchilari: matn, summa, sana, vaqt
export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
// 7 500 000 (ru-RU ajratgichi — bo'linmas bo'shliq — oddiy bo'shliqqa almashtiriladi)
export const money = (n: unknown): string => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
export const som = (n: unknown): string => money(n) + " so'm";
export const todayISO = (): string => new Date().toISOString().slice(0, 10);
export const addDays = (d: string, n: number): string => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x.toISOString().slice(0, 10);
};
export const fdate = (d: unknown): string => (d ? String(d).slice(0, 10) : '—');
export const sum = <T>(a: T[], f: (x: T) => unknown = x => x): number => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
// Summa maydoni: yozish davomida xonalarga bo'linadi (7 500 000); qiymati — raqam
export const numOf = (v: unknown): number => Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0;
export const fmtMoney = (v: unknown): string => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d ? d.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '';
};
// Qolgan vaqt: «2 kun 03:04:05»
export const hms = (ms: number): string => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (d ? d + ' kun ' : '') + [h, m, s].map(x => String(x).padStart(2, '0')).join(':');
};
export const inRange = (d: unknown, from?: string, to?: string): boolean =>
  !!d && (!from || String(d).slice(0, 10) >= from) && (!to || String(d).slice(0, 10) <= to);
