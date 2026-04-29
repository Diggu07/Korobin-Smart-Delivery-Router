const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../database/korobin.db');
const db = new Database(DB_PATH);

try { db.exec("ALTER TABLE Cities ADD COLUMN lat REAL"); } catch(e){}
try { db.exec("ALTER TABLE Cities ADD COLUMN lng REAL"); } catch(e){}
try { db.exec("ALTER TABLE Cities ADD COLUMN type TEXT DEFAULT 'city'"); } catch(e){}
try { db.exec("ALTER TABLE Drivers ADD COLUMN load INTEGER DEFAULT 0"); } catch(e){}
try { db.exec("ALTER TABLE Deliveries ADD COLUMN status TEXT DEFAULT 'pending'"); } catch(e){}
try { db.exec("ALTER TABLE Deliveries ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP"); } catch(e){}

// Fix Sodala and Ambada if they exist
db.prepare("UPDATE Cities SET type = 'locality' WHERE name IN ('Sodala', 'Ambada')").run();

// Rename drivers if they are the sample ones
const sampleDrivers = ['Ravi Kumar', 'Priya Sharma', 'Amit Singh', 'Sunita Patel'];
const newNames = ['Alpha', 'Beta', 'Gamma', 'Delta'];
sampleDrivers.forEach((oldName, i) => {
    db.prepare("UPDATE Drivers SET name = ? WHERE name = ?").run(newNames[i], oldName);
});

console.log("Real DB Migration Complete");
