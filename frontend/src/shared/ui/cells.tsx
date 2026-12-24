// Jadvallarda ko'p ishlatiladigan ustun va katakchalar
import type { ReactNode } from 'react';
import type { CrudColumn } from './CrudPage';
import { Badge, Tag } from './Badge';

export const indexCol: CrudColumn<any> = { label: 'T/r', render: (_, i) => i };

export const activeCol: CrudColumn<any> = {
  label: 'Holati',
  render: r => <Badge tone={r.active === false ? 'default' : 'ok'}>{r.active === false ? 'Nofaol' : 'Faol'}</Badge>,
};

export const yesNo = (v: unknown) => (v ? <Badge tone="ok">Ha</Badge> : <Badge>Yo'q</Badge>);

export const tags = (list: string[]) => list.map((t, i) => <Tag key={i}>{t}</Tag>);

// Rang nuqtasi va kodi (sabablar)
export const ColorDot = ({ color }: { color?: string }) => (
  <>
    <i className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: color }} />
    {color}
  </>
);

export const Muted = ({ children }: { children: ReactNode }) => <small className="text-muted">{children}</small>;
