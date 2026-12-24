// Frontend kirish nuqtasi (React + TypeScript, Vite).
//
// O'tish davri: sahifalar bosqichma-bosqich React'ga ko'chirilmoqda.
//  - Ilova qobig'i (router, kirish oynasi, menyu, yuqori panel): src/features/app.
//  - React'ga o'tgan bo'limlar: src/features/<bo'lim>/ — routes.js da reactPage(...) orqali ulanadi.
//    Umumiy UI (Tailwind): src/shared/ui, yordamchilar: src/shared/lib.
//  - Hali o'tmagan sahifalar: src/legacy/*.js — router ularni avvalgidek (root, params) bilan chaqiradi.
// Uslublar: src/styles/index.css (Tailwind + eski style.css bitta qatlamda).
import './styles/index.css';
import { bootApp } from './features/app';

bootApp();
