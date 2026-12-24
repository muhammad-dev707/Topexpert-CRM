// Sahifa sarlavhasi qatori (.page-head): chapda sarlavha, o'ngda tugmalar
import type { ReactNode } from 'react';

export function PageHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3.5">
      <h2 className="m-0 text-title text-head">{title}</h2>
      <div className="flex-1" />
      {children}
    </div>
  );
}
