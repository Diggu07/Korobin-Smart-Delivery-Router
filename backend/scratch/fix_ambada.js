const db = require('../db/database');
db.prepare("UPDATE cities SET type = 'locality' WHERE name = 'Ambada'").run();
console.log("Ambada fixed");
