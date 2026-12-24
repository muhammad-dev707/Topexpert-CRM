// Ikonka (Lucide to'plami, assets/icons/icons.ts). Noma'lum nom berilsa — ro'yxat ikonkasi (eski ico() bilan bir xil).
import { ICONS } from '@/assets/icons/icons';

export function Icon({ name, className = 'size-[1.15em] shrink-0 align-[-0.2em]' }: { name: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] || ICONS.list }}
    />
  );
}
