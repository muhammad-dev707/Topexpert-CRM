// Ko'prik: React komponentini eski sahifadagi tayyor element ichiga ochish (eski «panel(root, redraw)» funksiyalari uchun).
// Element DOM'dan olib tashlanganda React ildizi o'zi yopiladi.
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

export function mountReact(el: HTMLElement, node: ReactNode) {
  el.innerHTML = '';
  const host = document.createElement('div');
  el.appendChild(host);
  const root = createRoot(host);
  root.render(<StrictMode>{node}</StrictMode>);
  const obs = new MutationObserver(() => { if (!host.isConnected) { obs.disconnect(); root.unmount(); } });
  obs.observe(document.body, { childList: true, subtree: true });
}
