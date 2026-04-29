const db = require('../db/database');

const names = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'];
const drivers = db.prepare('SELECT id FROM drivers ORDER BY id ASC').all();

drivers.forEach((d, i) => {
    if (names[i]) {
        db.prepare('UPDATE drivers SET name = ? WHERE id = ?').run(names[i], d.id);
    }
});

console.log("Drivers renamed to Alpha, Beta, Gamma...");
