// Bo'sh holat matni (eski .empty): qizil (muted — kulrang), markazda, 26px ichki bo'shliq
import type { ReactNode } from 'react';

export function Empty({ children, card = false, muted = false }: { children: ReactNode; card?: boolean; muted?: boolean }) {
  return <div className={`p-6.5 text-center ${muted ? 'text-muted' : 'text-bad'} ${card ? 'rounded-card bg-card shadow-card' : ''}`}>{children}</div>;
}
