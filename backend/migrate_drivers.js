const db = require('./db/database');
try {
    db.exec("ALTER TABLE drivers ADD COLUMN current_city TEXT DEFAULT 'Delhi'");
    console.log("Migration successful: added current_city to drivers");
} catch (e) {
    console.log("Migration skipped: " + e.message);
}
process.exit();
