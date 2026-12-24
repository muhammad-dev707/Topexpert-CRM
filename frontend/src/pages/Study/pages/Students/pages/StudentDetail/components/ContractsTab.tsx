// «Shartnomalar» tabi: Shartnomalar bo'limining jadvali (tahrirlash va chop etish tugmalari bilan)
import { by } from '@/shared/legacy';
import { useRefresh } from '@/shared/lib/useRefresh';
import { Html } from '../../../../../components/Html';
import { tableEvents } from '../../../../../lib/core';
import { contractEditModal, contractsPanel, printContract } from '../../../../../lib/actions';

export function ContractsTab({ studentId, refresh }: { studentId: number; refresh: () => void }) {
  const redraw = useRefresh();
  const bind = (el: HTMLElement) => {
    tableEvents(el, redraw);
    el.querySelectorAll<HTMLElement>('[data-cedit]').forEach(b => (b.onclick = () => contractEditModal(by('contracts', b.dataset.cedit), refresh)));
    el.querySelectorAll<HTMLElement>('[data-cprint]').forEach(b => (b.onclick = () => printContract(by('contracts', b.dataset.cprint))));
  };
  return <Html html={contractsPanel(studentId)} bind={bind} />;
}
