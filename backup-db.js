const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const source = path.join(__dirname, 'data', 'app.db');
const backup = path.join(__dirname, 'data', 'app.backup.db');

if (!fs.existsSync(source)) throw new Error('data/app.db topilmadi');
if (fs.existsSync(backup)) fs.unlinkSync(backup);

const db = new DatabaseSync(source);
db.exec("VACUUM INTO '" + backup.replace(/'/g, "''") + "'");
db.close();
console.log('SQLite backup tayyor:', backup);
