// Ko'prik: React komponentini mavjud router (src/legacy/main.js) sahifasi sifatida ulash.
// Router har sahifaga `view` elementi va URL parametrlarini beradi; biz uning ichiga React ildizini ochamiz.
// Boshqa sahifaga o'tilganda router `view` ichini almashtiradi — shunda React ildizi avtomatik yopiladi.
import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

export type RouteParams = Record<string, string>;
export type LegacyRoute = (view: HTMLElement, params: RouteParams) => void;

export function reactPage<P extends { params?: RouteParams }>(Page: ComponentType<P>, extra?: Omit<P, "params">): LegacyRoute {
  return (view, params) => {
    view.innerHTML = '';
    const host = document.createElement('div');
    view.appendChild(host);
    const root = createRoot(host);
    root.render(
      <StrictMode>
        <Page {...(extra as P)} params={params} />
      </StrictMode>,
    );
    // host DOM'dan olib tashlanganda (boshqa sahifa ochilganda) React ildizini tozalaymiz
    const obs = new MutationObserver(() => {
      if (!host.isConnected) { obs.disconnect(); root.unmount(); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  };
}
