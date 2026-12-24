// Drag & drop: kartochka (dars) → katak (td). Katak ma'lumoti (DropInfo) sahifadagi resolve() orqali { date, day, slot, roomId? } ga aylanadi
import type { DragEvent } from 'react';
import { by } from '@/services/store';
import type { TRec } from './model';
import { moveLesson, type MoveTo } from './Dialogs/MoveLesson';

export interface Drag { ids: number[]; date: string }
export interface DropInfo { slot: number; day?: number; col?: string }
export type Resolve = (info: DropInfo, d: Drag) => MoveTo | null;

let drag: Drag | null = null;
const clear = () => document.querySelectorAll('[data-over]').forEach(x => x.removeAttribute('data-over'));

// kartochka: ids — bir nechta guruh birlashgan kartochkada hammasi
export const dragProps = (ids: string, date: string) => ({
  draggable: true,
  onDragStart: (e: DragEvent<HTMLElement>) => {
    const el = e.currentTarget;
    drag = { ids: ids.split(',').map(Number), date };
    e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ids.split(',')[0]);
    setTimeout(() => el.setAttribute('data-dragging', ''));
  },
  onDragEnd: (e: DragEvent<HTMLElement>) => { e.currentTarget.removeAttribute('data-dragging'); clear(); drag = null; },
});

// katak
export const dropProps = (info: DropInfo, resolve: Resolve, sem: number, after: () => void) => ({
  onDragOver: (e: DragEvent<HTMLElement>) => {
    if (!drag) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const td = e.currentTarget; if (!td.hasAttribute('data-over')) { clear(); td.setAttribute('data-over', ''); }
  },
  onDragLeave: (e: DragEvent<HTMLElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) e.currentTarget.removeAttribute('data-over'); },
  onDrop: (e: DragEvent<HTMLElement>) => {
    e.preventDefault(); clear(); if (!drag) return;
    const d = drag; drag = null;
    const items = d.ids.map(id => by<TRec>('timetable', id)).filter(Boolean) as TRec[];
    const to = items.length && resolve(info, d);
    if (to) moveLesson(items, d.date, to, sem, after);
  },
});

// katak ustiga sudralganda (eski .drop-over)
export const DROP_OVER = 'data-over:bg-primary-l! data-over:outline-2 data-over:-outline-offset-3 data-over:outline-primary data-over:outline-dashed';
