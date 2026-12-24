// JSHSHIR / passport: ko'z tugmasi bosilguncha yashirin
import { useState } from 'react';
import { Icon } from '@/components/common/Icon';

const btn = 'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-control border bg-white px-2.25 py-1 font-[inherit] text-small';

export function PiiCell({ pinfl, passport }: { pinfl?: string; passport?: string }) {
  const [show, setShow] = useState(false);
  if (!pinfl && !passport) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        title={show ? 'Yashirish' : "Ko'rsatish"}
        aria-label="JSHSHIR va passportni ko'rsatish"
        className={`${btn} ${show ? 'border-primary text-primary' : 'border-line text-control hover:border-primary hover:text-primary'}`}
        onClick={e => { e.stopPropagation(); setShow(!show); }}
      >
        <Icon name="eye" className="size-btn-icon shrink-0" />
      </button>
      <span className="tracking-mask text-muted" hidden={show}>•••• ••••</span>
      <span hidden={!show}>{pinfl || '—'}<br /><small className="text-muted">{passport || ''}</small></span>
    </span>
  );
}
