// Ilova qobig'i: router, kirish oynasi, menyu, yuqori panel, filiallar. bootApp() — #root ga ulaydi.
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import { App } from './App';

export function bootApp() {
  // StrictMode ishlatilmaydi: router eski sahifalarni #view ichiga bevosita chizadi (ikki marta chizilmasin)
  createRoot(document.getElementById('root')!).render(createElement(App));
}
