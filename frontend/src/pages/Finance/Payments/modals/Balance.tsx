// Talaba balansi: manfiy — qizil (qarz), aks holda yashil
import { money } from '@/utils/formatters';

export function Balance({ value }: { value: unknown }) {
  return <span className={Number(value) < 0 ? 'text-bad' : 'text-ok'}>{money(value)}</span>;
}
