-- ============================================================
-- Korobin Smart Logistics Database Schema
-- SQLite compatible
-- ============================================================

PRAGMA foreign_keys = ON;

-- -------------------------
-- CITIES
-- -------------------------
CREATE TABLE IF NOT EXISTS Cities (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE,
    lat  REAL,
    lng  REAL,
    type TEXT    DEFAULT 'city'
);

-- -------------------------
-- ROADS (weighted edges)
-- -------------------------
CREATE TABLE IF NOT EXISTS Roads (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    source_city      TEXT    NOT NULL,
    destination_city TEXT    NOT NULL,
    distance         REAL    NOT NULL,   -- km
    travel_time      REAL    NOT NULL,   -- hours
    fuel_cost        REAL    NOT NULL,   -- INR
    FOREIGN KEY (source_city)      REFERENCES Cities(name),
    FOREIGN KEY (destination_city) REFERENCES Cities(name)
);

-- -------------------------
-- DRIVERS
-- -------------------------
CREATE TABLE IF NOT EXISTS Drivers (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name                TEXT    NOT NULL,
    availability        INTEGER NOT NULL DEFAULT 1,  -- 1=available, 0=busy
    assigned_deliveries INTEGER NOT NULL DEFAULT 0,
    load                INTEGER NOT NULL DEFAULT 0
);

-- -------------------------
-- DELIVERIES
-- -------------------------
CREATE TABLE IF NOT EXISTS Deliveries (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    source          TEXT    NOT NULL,
    destination     TEXT    NOT NULL,
    priority        TEXT    DEFAULT 'medium', 
    status          TEXT    DEFAULT 'pending',
    assigned_driver TEXT    DEFAULT NULL,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source)      REFERENCES Cities(name),
    FOREIGN KEY (destination) REFERENCES Cities(name)
);

-- ============================================================
-- SAMPLE DATA  (8 cities, 12 roads, 4 drivers)
-- ============================================================

INSERT OR IGNORE INTO Cities (name) VALUES
    ('Delhi'),
    ('Noida'),
    ('Ghaziabad'),
    ('Agra'),
    ('Jaipur'),
    ('Lucknow'),
    ('Kanpur'),
    ('Mathura');

-- Roads (bidirectional – insert both directions for undirected graph)
INSERT OR IGNORE INTO Roads (source_city, destination_city, distance, travel_time, fuel_cost) VALUES
    -- Delhi ↔ Noida
    ('Delhi',      'Noida',      20,   0.4,  150),
    ('Noida',      'Delhi',      20,   0.4,  150),
    -- Delhi ↔ Ghaziabad
    ('Delhi',      'Ghaziabad',  25,   0.5,  190),
    ('Ghaziabad',  'Delhi',      25,   0.5,  190),
    -- Delhi ↔ Jaipur
    ('Delhi',      'Jaipur',    270,   4.5, 2050),
    ('Jaipur',     'Delhi',     270,   4.5, 2050),
    -- Delhi ↔ Agra
    ('Delhi',      'Agra',      210,   3.5, 1600),
    ('Agra',       'Delhi',     210,   3.5, 1600),
    -- Noida ↔ Ghaziabad
    ('Noida',      'Ghaziabad',  15,   0.3,  115),
    ('Ghaziabad',  'Noida',      15,   0.3,  115),
    -- Noida ↔ Agra
    ('Noida',      'Agra',      200,   3.3, 1520),
    ('Agra',       'Noida',     200,   3.3, 1520),
    -- Agra ↔ Jaipur
    ('Agra',       'Jaipur',    240,   4.0, 1830),
    ('Jaipur',     'Agra',      240,   4.0, 1830),
    -- Agra ↔ Mathura
    ('Agra',       'Mathura',    58,   1.0,  445),
    ('Mathura',    'Agra',       58,   1.0,  445),
    -- Agra ↔ Kanpur
    ('Agra',       'Kanpur',    286,   4.8, 2180),
    ('Kanpur',     'Agra',      286,   4.8, 2180),
    -- Kanpur ↔ Lucknow
    ('Kanpur',     'Lucknow',    80,   1.4,  615),
    ('Lucknow',    'Kanpur',     80,   1.4,  615),
    -- Delhi ↔ Lucknow
    ('Delhi',      'Lucknow',   555,   8.0, 4230),
    ('Lucknow',    'Delhi',     555,   8.0, 4230),
    -- Mathura ↔ Delhi
    ('Mathura',    'Delhi',     145,   2.5, 1110),
    ('Delhi',      'Mathura',   145,   2.5, 1110);

INSERT OR IGNORE INTO Drivers (name, availability, assigned_deliveries) VALUES
    ('Ravi Kumar',    1, 0),
    ('Priya Sharma',  1, 0),
    ('Amit Singh',    1, 0),
    ('Sunita Patel',  1, 0);
