// Rangli fonli ikonka qutisi (eski .kpi .ico): ko'rsatkich kartalari, integratsiya va market kartalarida
import { Icon } from './Icon';

export function IconBox({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-icon bg-primary text-white shadow-icon ${large ? 'size-9' : 'size-8'}`}>
      <Icon name={name} className={large ? 'size-5' : 'size-4.25'} />
    </span>
  );
}
