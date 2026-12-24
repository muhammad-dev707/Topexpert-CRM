// O'quvchi holati belgisi (eski stBadge): rangi STU_ST dan
import { STU_ST } from '../lib/core';

export function StBadge({ status }: { status: string }) {
  const [color, bg] = STU_ST[status] || STU_ST.Boshqa;
  return (
    <span className="inline-block rounded-badge px-2 py-0.5 text-label font-medium whitespace-nowrap" style={{ color, background: bg }}>
      {`● ${status}`}
    </span>
  );
}
