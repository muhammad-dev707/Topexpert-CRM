import type { KeyboardEvent } from 'react';

// Enter bosilsa — oynaning tasdiq tugmasi bosiladi
export const enterSubmits = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  e.currentTarget.closest('[role=dialog]')?.querySelector<HTMLButtonElement>('[data-ok]')?.click();
};
