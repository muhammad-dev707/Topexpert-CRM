// Kontrakt jadvali: guruh qatorlari (bosilsa o'quvchilari ochiladi) va jami qatori
import { money } from '@/utils/formatters';
import { sum } from '@/utils/format';
import { Badge } from '@/components/common/Badge';
import { Icon } from '@/components/common/Icon';
import { pct, type ContractRow, type Totals } from '../contracts.logic';
import { PayBar } from './PayBar';

const th = 'cursor-default border-b border-line p-2.5 text-left text-label font-semibold tracking-th whitespace-nowrap text-ink uppercase';
const td = 'border-b border-row-line p-2.5 align-middle';
const r = 'text-right whitespace-nowrap';
const HEAD: [string, boolean][] = [['Guruh', false], ["O'quvchi FISH", false], ["Yo'nalish", false], ['Kurs', false], ['Telefon', false], ['Kontrakt', true], ['Tushum', true], ['Qoldiq (yillik)', true], ['Bugungi qarz', true], ['Holat', false], ["To'lov %", false]];

interface Props {
  groups: Record<string, ContractRow[]>;
  keys: string[];
  open: Set<string>;
  total: Totals;
  onToggle: (g: string) => void;
}

export function ContractTable({ groups, keys, open, total: T, onToggle }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-body">
        <thead>
          <tr>{HEAD.map(([l, num]) => <th key={l} className={`${th} ${num ? r : ''}`}>{l}</th>)}</tr>
        </thead>
        <tbody>
          {keys.map(gk => {
            const rs = groups[gk].sort((a, b) => a.s.fullname.localeCompare(b.s.fullname));
            const c = sum(rs, x => x.contract), t = sum(rs, x => x.t), d = sum(rs, x => x.debt), dn = rs.filter(x => x.debt > 0).length;
            const isOpen = open.has(gk);
            return [
              <tr key={gk} onClick={() => onToggle(gk)} className="cursor-pointer bg-soft hover:bg-row-hover">
                <td className={td}><b><Icon name={isOpen ? 'back' : 'layers'} className="size-3.5 shrink-0 align-[-2px] text-primary" />{` ${gk}`}</b></td>
                <td className={td}>{`${rs.length} ta o'quvchi`}</td>
                <td className={td}>{rs[0].dir}</td>
                <td className={td}>{rs[0].kurs}</td>
                <td className={td}></td>
                <td className={`${td} ${r}`}>{money(c)}</td>
                <td className={`${td} ${r}`}>{money(t)}</td>
                <td className={`${td} ${r}`}>{money(c - t)}</td>
                <td className={`${td} ${r} text-bad`}>{d ? money(d) : '—'}</td>
                <td className={td}>{dn ? <Badge tone="bad">{`${dn} qarzdor`}</Badge> : <Badge tone="ok">✓</Badge>}</td>
                <td className={td}><PayBar p={pct(t, c)} /></td>
              </tr>,
              ...(isOpen
                ? rs.map((x, i) => (
                    <tr key={gk + '/' + x.s.id} className="hover:bg-row-hover">
                      <td className={`${td} pl-7 text-muted`}>{i + 1}</td>
                      <td className={td}><a href={`#/students/${x.s.id}`}>{x.s.fullname}</a></td>
                      <td className={td}>{x.dir}</td>
                      <td className={td}>{x.kurs}</td>
                      <td className={td}>{x.s.phone || ''}</td>
                      <td className={`${td} ${r}`}>{money(x.contract)}</td>
                      <td className={`${td} ${r}`}>{money(x.t)}</td>
                      <td className={`${td} ${r}`}>{money(x.rest)}</td>
                      <td className={`${td} ${r} ${x.debt ? 'text-bad' : ''}`}>{x.debt ? money(x.debt) : '0'}</td>
                      <td className={td}>{x.debt ? <Badge tone="bad">Qarzdor</Badge> : <Badge tone="ok">✓</Badge>}</td>
                      <td className={td}><PayBar p={pct(x.t, x.contract)} /></td>
                    </tr>
                  ))
                : []),
            ];
          })}
          <tr className="hover:bg-row-hover">
            {[
              <b>Jami</b>, `${T.n} ta`, '', '', '',
              <b>{money(T.c)}</b>, <b>{money(T.t)}</b>, <b>{money(T.c - T.t)}</b>, <b>{money(T.d)}</b>,
              <b>{`${T.dn} qarzdor`}</b>, <PayBar p={pct(T.t, T.c)} />,
            ].map((cell, i) => (
              <td key={i} className={`${td} border-t-2 border-t-line bg-soft-2 ${i >= 5 && i <= 8 ? r : ''} ${i === 8 ? 'text-bad' : ''}`}>{cell}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
