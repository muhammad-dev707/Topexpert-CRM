// Panel ichidagi oddiy jadval (sahifalashsiz)
import type { ReactNode } from 'react';

export function MiniTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full border-collapse text-body">
      <thead>
        <tr>
          {head.map(h => <th key={h} className="cursor-default border-b border-line p-2.5 text-left text-label font-semibold tracking-th whitespace-nowrap text-ink uppercase">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="hover:bg-row-hover">
            {r.map((c, j) => <td key={j} className="border-b border-row-line p-2.5 align-middle">{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
