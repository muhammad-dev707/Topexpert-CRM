const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync('data/app.db');
for (const col of ['students', 'groups', 'directions', 'payments', 'enrollments', 'contracts']) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM records WHERE col=? AND archived=?').get(col, 0);
  console.log(col + ': ' + row.count);
}
const source = JSON.parse(fs.readFileSync('import/topex9.json', 'utf8'));
const left = source.students.filter(student => student.left).length;
console.log('Excel students: ' + source.students.length);
console.log('Excel active: ' + (source.students.length - left));
console.log('Excel left: ' + left);
db.close();
