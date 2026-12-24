// Qisqa bildirishnoma (o'ng yuqori burchakda, 2.8 soniya)
const TONE = { '': 'bg-deep', ok: 'bg-ok', err: 'bg-bad' } as const;

export function toast(msg: string, type: '' | 'ok' | 'err' = ''): void {
  const t = document.createElement('div');
  t.className = `toast fixed right-5 top-5 z-200 rounded-stat px-4.5 py-3 text-white shadow-card animate-fade-down ${TONE[type] ?? TONE['']}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}
