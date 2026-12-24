// Lokal bazaning zaxira nusxasi: backend/data/app.db -> backend/data/app.backup.db
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { BACKEND_ROOT } from '../src/paths';

const source = path.join(BACKEND_ROOT, 'data', 'app.db');
const backup = path.join(BACKEND_ROOT, 'data', 'app.backup.db');

if (!fs.existsSync(source)) throw new Error('data/app.db topilmadi');
if (fs.existsSync(backup)) fs.unlinkSync(backup);

const db = new DatabaseSync(source);
db.exec("VACUUM INTO '" + backup.replace(/'/g, "''") + "'");
db.close();
console.log('SQLite backup tayyor:', backup);
