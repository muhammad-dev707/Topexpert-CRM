// Yo'nalishlar: faol ro'yxat (o'quv rejasi, guruhlari, o'quvchilar soni) va arxiv (guruhlari bilan birga tiklash)
import { useState } from 'react';
import { api } from '@/services/api';
import { archive, by, nameOf, save, store } from '@/services/store';
import { toast } from '@/components/common/toast';
import { useRefresh } from '@/hooks/useRefresh';
import { Tag } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type Column } from '@/components/common/DataTable';
import { confirmDialog } from '@/components/common/Modal';
import { PageHead } from '@/components/common/PageHead';
import { Tabs } from '@/components/common/Tabs';
import { fdate, groupStudents, load, money, sum, type Rec } from '../lib/core';
import { directionModal } from './components/DirectionModal';

type View = 'active' | 'archive';
const fd = (d?: string) => (d ? d.split('-').reverse().join('.') : '');
// havola ko'rinishidagi teg (eski <a class="tagc">: ustiga kelganda asosiy rang)
const tagLink = 'my-px mr-0.5 inline-block rounded-tag border border-tag-line bg-tag-bg px-1.75 py-px text-label text-tag hover:text-primary';

export function Directions() {
  const refresh = useRefresh();
  const [view, setView] = useState<View>('active');
  const [arch, setArch] = useState<{ directions: Rec[]; groups: Rec[] }>({ directions: [], groups: [] });
  const loadArch = async () => {
    const [ds, gs] = await Promise.all([api<Rec[]>('/api/directions?archived=1'), api<Rec[]>('/api/groups?archived=1')]);
    const next = { directions: ds.sort((a, b) => String(b._archivedAt).localeCompare(String(a._archivedAt))), groups: gs };
    setArch(next);
    return next;
  };
  const isArch = view === 'archive';
  const rows = isArch ? arch.directions : ((store.data.directions || []) as Rec[]).slice();
  const groupsOf = (r: Rec) => (isArch ? arch.groups.filter(g => g.directionId === r.id && g.archivedByDirection === r.id) : (store.data.groups as Rec[]).filter(g => g.directionId === r.id));

  const remove = (id: number) => {
    const dir = by<Rec>('directions', id)!;
    const gs = (store.data.groups as Rec[]).filter(g => g.directionId === dir.id);
    confirmDialog(<>
      <b>{dir.name}</b> yo'nalishi arxivga o'tkaziladi.
      {gs.length > 0 && <><br /><br />Unga tegishli <b>{`${gs.length} ta guruh`}</b>{` ham arxivga tushadi: ${gs.map(g => g.name).join(', ')}`}</>}
    </>, async () => {
      for (const g of gs) { await save('groups', { ...g, archivedByDirection: dir.id }); await archive('groups', g.id); }
      await archive('directions', dir.id);
      toast(`Yo'nalish arxivlandi${gs.length ? `, ${gs.length} ta guruh ham` : ''}`, 'ok'); refresh();
    }, 'Arxivga');
  };
  const restore = async (id: number) => {
    const gs = arch.groups.filter(g => g.archivedByDirection === id);
    await api(`/api/directions/${id}/restore`, 'POST');
    for (const g of gs) { await api(`/api/groups/${g.id}/restore`, 'POST'); await api(`/api/groups/${g.id}`, 'PUT', { archivedByDirection: null }); }
    await load(); await loadArch();
    toast(`Yo'nalish tiklandi${gs.length ? `, ${gs.length} ta guruh ham` : ''}`, 'ok');
  };

  const cols: Column<Rec>[] = [
    { label: 'T/r', render: (_, i) => i },
    { label: "Yo'nalish", sort: r => r.name, render: r => <><b>{r.name}</b>{r.description && <><br /><small className="text-muted">{r.description}</small></>}</> },
    { label: "O'qish muddati", render: r => (r.startDate ? `${fd(r.startDate)} — ${fd(r.endDate)}` : <span className="text-muted">—</span>) },
    { label: "Yillik to'lov", num: true, render: r => (r.price ? <>{money(r.price)}<br /><small className="text-muted">{`oyiga ${money(Math.round(r.price / 10))}`}</small></> : '—') },
    ...(isArch ? [] : [{
      label: "O'quv rejasi (fanlar)",
      render: (r: Rec) => ((r.plan || []).length
        ? (r.plan as Rec[]).map((p, i) => <span key={i} title={nameOf('teachers', p.teacherId, 'fullname')}><Tag>{`${nameOf('courses', p.courseId)}${p.split ? ' (A/B)' : ''} · ${p.hours}s`}</Tag></span>)
        : <span className="text-muted">Fan biriktirilmagan</span>),
    }]),
    {
      label: 'Guruhlar',
      render: r => { const gs = groupsOf(r); return gs.length ? gs.map(g => (isArch ? <Tag key={g.id}>{g.name}</Tag> : <a key={g.id} className={tagLink} href={`#/groups/${g.id}`}>{g.name}</a>)) : <span className="text-muted">—</span>; },
    },
    isArch
      ? { label: 'Arxivlangan sana', render: r => fdate(r._archivedAt) }
      : { label: "O'quvchilar", num: true, render: r => sum(groupsOf(r), g => groupStudents(g.id).length) },
    {
      label: '',
      render: r => (isArch
        ? <Button size="sm" variant="ok" onClick={() => restore(r.id)}>Tiklash</Button>
        : <span className="whitespace-nowrap">
            <Button size="sm" icon="edit" onClick={() => directionModal(by<Rec>('directions', r.id), refresh)} />{' '}
            <Button size="sm" icon="trash" title="Arxivga" onClick={() => remove(r.id)} />
          </span>),
    },
  ];
  const switchView = async (v: View) => { if (v === 'archive') await loadArch(); setView(v); };

  return (
    <>
      <PageHead title="Yo'nalishlar">
        {!isArch && <Button variant="primary" icon="plus" onClick={() => directionModal({}, refresh)}>Yangi yo'nalish</Button>}
      </PageHead>
      <Tabs items={[{ key: 'active', label: `Faol yo'nalishlar (${(store.data.directions || []).length})` }, { key: 'archive', label: 'Arxiv' }]} value={view} onChange={switchView} />
      <Card>
        {isArch && <p className="mt-0 text-muted">Arxivdagi yo'nalishlar. «Tiklash» bosilsa, yo'nalish bilan birga arxivga tushgan guruhlari ham qaytadi.</p>}
        <DataTable
          id={isArch ? 'dirsArch' : 'dirs'}
          cols={cols}
          rows={rows}
          perPage={25}
          rowKey={r => r.id}
          empty={isArch ? "Arxiv bo'sh" : "Yo'nalish yo'q. «Yangi yo'nalish» tugmasini bosing: nomi, o'qish muddati va to'lov summasi kiritiladi."}
        />
      </Card>
    </>
  );
}
