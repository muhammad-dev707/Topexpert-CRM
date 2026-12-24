// Dars jadvali: B-ilova CSV'larini bazaga yuklash va natijani TZ sonlari bilan tekshirish.
// Ishlatish: npm run tt:import   (baza: .env dagi DB_PATH yoki data/app.db)
'use strict';
import path from 'path';
import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import { makeStore } from '../src/lib/tt/store';
import { runImport } from '../src/lib/tt/importer';
import { BACKEND_ROOT, fromBackend, loadEnv } from '../src/paths';
loadEnv();

const root = BACKEND_ROOT;
const dbFile = process.env.DB_PATH ? fromBackend(process.env.DB_PATH) : path.join(root, 'data', 'app.db');
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
const dir = process.env.TT_IMPORT_DIR ? fromBackend(process.env.TT_IMPORT_DIR) : path.join(root, 'import', 'schedule');
const store = makeStore(new DatabaseSync(dbFile));
const rep = runImport(store, { roomsCsv: path.join(dir, 'rooms.csv'), lessonsCsv: path.join(dir, 'lessons.csv') });

const line = (k, v) => console.log(k.padEnd(22), v);
console.log('Baza:', dbFile);
for (const k of ['rooms', 'teachers', 'subjects', 'groups', 'lessons']) line(k, `yangi ${rep[k].added}, jami ${rep[k].total}`);
line('periods', `yangi ${rep.periods.added}`);
const g = rep.verify.got;
line('Dars yozuvlari', g.records);
line('Haftalik darslar', `${g.weekly} (Du ${g.perDay[1]}, Se ${g.perDay[2]}, Chor ${g.perDay[3]}, Pay ${g.perDay[4]}, Ju ${g.perDay[5]}, Sha ${g.perDay[6]})`);
line('Kesishgan juftlar', `o'qituvchi ${g.pairs.teacher}, xona ${g.pairs.room}, guruh ${g.pairs.group}`);
line("Sig'imdan oshgan", g.overCapacity);
for (const p of rep.problems) console.log('Muammo:', p);
if (rep.verify.ok) console.log('Tekshiruv: TZ sonlari bilan MOS ✔');
else { console.log('Tekshiruv: MOS EMAS ✘'); rep.verify.diffs.forEach(d => console.log('  -', d)); process.exitCode = 1; }
