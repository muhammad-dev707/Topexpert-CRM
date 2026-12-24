// «Yorliq — qiymat» ro'yxati (.kv)
import type { ReactNode } from 'react';

export interface KeyValueItem {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}

export function KeyValue({ items }: { items: KeyValueItem[] }) {
  return (
    <dl className="mx-0 my-[1em] grid grid-cols-[var(--spacing-kv)_1fr] gap-x-2.5 gap-y-1.5 text-body">
      {items.map(it => (
        <div key={it.label} className="contents">
          <dt className="text-muted">{it.label}</dt>
          <dd className={`m-0 ${it.valueClassName ?? 'text-ink'}`}>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
