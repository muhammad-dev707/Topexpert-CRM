// Frontend kirish nuqtasi (React + TypeScript, Vite).
//
// O'tish davri: sahifalar bosqichma-bosqich React'ga ko'chirilmoqda.
//  - React'ga o'tgan bo'limlar: src/features/<bo'lim>/ — routes.js da reactPage(...) orqali ulanadi.
//    Umumiy UI (Tailwind): src/shared/ui, yordamchilar: src/shared/lib.
//  - Hali o'tmagan sahifalar: src/legacy/*.js — avvalgidek ishlaydi.
// Uslublar: src/styles/index.css (Tailwind + eski style.css bitta qatlamda).
// Router, menyu va kesh (src/legacy/main.js, core.js) hamma sahifa o'tgach React'ga ko'chiriladi.
import './styles/index.css';
import './legacy/main.js';
