// «Shartnomalar» tabi: Shartnomalar bo'limining jadvali (tahrirlash va chop etish tugmalari bilan)
import { ContractsPanel } from '@/pages/Finance/Contracts';

export function ContractsTab({ studentId, refresh }: { studentId: number; refresh: () => void }) {
  return <ContractsPanel studentId={studentId} after={refresh} />;
}
