const Database = require('better-sqlite3');
const path = require('path');

// Database file in db folder
const db = new Database(path.join(__dirname, 'korobin.db'));

// Speed up reads
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS cities (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    lat  REAL,
    lng  REAL
  );

  CREATE TABLE IF NOT EXISTS roads (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    from_city       TEXT NOT NULL,
    to_city         TEXT NOT NULL,
    distance_km     REAL NOT NULL,
    travel_time_hrs REAL NOT NULL,
    fuel_cost_inr   REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS drivers (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    load INTEGER DEFAULT 0,
    current_city TEXT DEFAULT 'Delhi'
  );

  CREATE TABLE IF NOT EXISTS deliveries (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source          TEXT NOT NULL,
    destination     TEXT NOT NULL,
    priority        TEXT DEFAULT 'medium',
    assigned_driver TEXT DEFAULT NULL,
    status          TEXT DEFAULT 'pending'
  );
`);

module.exports = db;
