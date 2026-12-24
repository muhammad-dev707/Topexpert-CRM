// Holat belgisi (.badge) va fan tegi (.tagc)
import type { HTMLAttributes, ReactNode } from 'react';

type Tone = 'default' | 'ok' | 'bad' | 'warn' | 'info' | 'pri';
const tones: Record<Tone, string> = {
  default: 'bg-chip text-subtle',
  ok: 'bg-ok-l text-ok',
  bad: 'bg-bad-l text-bad',
  warn: 'bg-warn-l text-warn',
  info: 'bg-info-l text-info',
  pri: 'bg-primary-l text-primary',
};

export function Badge({ tone = 'default', className = '', children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={`inline-block rounded-badge px-2 py-0.5 text-label font-medium ${tones[tone]} ${className}`}>{children}</span>;
}

export function Tag({ children, className = '', ...rest }: { children: ReactNode } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={`my-px mr-0.5 inline-block rounded-tag border border-tag-line bg-tag-bg px-1.75 py-px text-label text-tag ${className}`} {...rest}>{children}</span>
  );
}
