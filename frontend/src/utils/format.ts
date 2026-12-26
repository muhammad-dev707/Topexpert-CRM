// Umumiy formatlash yordamchilari

// F.I.O dan bosh harflar (avatar uchun): «Nodir Ro'ziyev» → «NR»
export const initials = (fullname: string): string =>
  fullname.split(' ').map(w => w[0] ?? '').slice(0, 2).join('');

export const sum = <T,>(list: T[], pick: (x: T) => unknown = x => x): number =>
  list.reduce((s, x) => s + (Number(pick(x)) || 0), 0);

// Telefon: +998 dan keyingi 9 raqam → «90 123-45-67» ko'rinishida
// «998» faqat to'liq raqamda (9 xonadan uzun) olib tashlanadi: «99 835-78-80» kabi 998 bilan boshlanadigan raqam kesilmasin
export const phoneDigits = (v: unknown): string => {
  const d = String(v ?? '').replace(/\D/g, '');
  return (d.length > 9 && d.startsWith('998') ? d.slice(3) : d).slice(0, 9);
};
export const formatPhone = (digits: string): string =>
  digits.replace(/^(\d{2})(\d{3})(\d{2})(\d{2}).*/, '$1 $2-$3-$4');

// Summa maydoni: yozish davomida xonalarga bo'linadi (7 500 000)
export const formatMoneyInput = (v: unknown): string => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d ? d.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '';
};
export const parseMoney = (v: unknown): number => Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0;

// CSV eksport (Excel ochadi): «;» bilan ajratilgan, UTF-8 BOM bilan
export interface CsvColumn<T> {
  label: string;
  csv: (row: T, index: number) => unknown;
}
export function exportCsv<T>(name: string, cols: CsvColumn<T>[], rows: T[]): void {
  const clean = (v: unknown) => String(v ?? '').replace(/<[^>]+>/g, '').replace(/"/g, '""');
  const lines = [cols.map(c => c.label).join(';'), ...rows.map((r, i) => cols.map(c => `"${clean(c.csv(r, i + 1))}"`).join(';'))];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv';
  a.click();
}

// Fayl PDF ekanini aniqlash (diplom/sertifikat)
export const isPdfFile = (file: { type?: string; data?: string; name?: string } | null | undefined): boolean =>
  /pdf/i.test(file?.type || '') || /^data:application\/pdf/i.test(file?.data || '') || /\.pdf$/i.test(file?.name || '');
