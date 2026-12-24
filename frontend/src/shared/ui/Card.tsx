// Karta (.card) va chegarali tekis karta (.card.flat)
import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ flat = false, className = '', ...rest }: { flat?: boolean } & HTMLAttributes<HTMLDivElement>) {
  const look = flat ? 'border border-line' : 'shadow-card';
  return <div className={`rounded-card bg-card p-4 ${look} ${className}`} {...rest} />;
}

// Kartadagi kichik sarlavha (h4)
export function CardTitle({ children }: { children: ReactNode }) {
  return <h4 className="m-0 mb-2.5 font-bold text-head">{children}</h4>;
}
