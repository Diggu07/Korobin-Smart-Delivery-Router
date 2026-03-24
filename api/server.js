// ============================================================
// server.js  –  Kōrobin REST API Bridge
// Express + better-sqlite3 + C++ child process
// Port: 3000
// ============================================================

const express    = require('express');
const bodyParser = require('body-parser');
const cors       = require('cors');
const Database   = require('better-sqlite3');
const { spawnSync } = require('child_process');
const path       = require('path');
const fs         = require('fs');

const app  = express();
const PORT = 3000;

// ---- Middleware ----
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ============================================================
// Database setup
// ============================================================
const DB_PATH     = path.join(__dirname, '../database/korobin.db');
const SCHEMA_PATH = path.join(__dirname, '../database/schema.sql');

const db = new Database(DB_PATH);
db.pragma('foreign_keys = ON');

// Create tables & seed data on first run
const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
// Split on semicolons and run each statement
schema.split(';').forEach(stmt => {
    const s = stmt.trim();
    if (s.length > 0) {
        try { db.exec(s + ';'); } catch (e) { /* already exists – skip */ }
    }
});

console.log('✅ Database ready:', DB_PATH);

// ============================================================
// C++ engine helper
// Builds the full JSON payload (with cities + roads from DB)
// and spawns the korobin.exe binary, returns parsed result.
// ============================================================
const ENGINE_PATH = path.join(__dirname, '../backend/korobin.exe');

function runEngine(payload) {
    // Attach live cities + roads from DB into the payload
    const cities = db.prepare('SELECT name FROM Cities').all().map(r => r.name);
    const roads  = db.prepare(
        'SELECT source_city as [from], destination_city as [to], distance, travel_time as travelTime, fuel_cost as fuelCost FROM Roads'
    ).all();

    const fullPayload = { ...payload, cities, roads };
    const input = JSON.stringify(fullPayload);

    const proc = spawnSync(ENGINE_PATH, [], {
        input,
        encoding: 'utf8',
        timeout: 10000
    });

    if (proc.error) throw new Error('Engine spawn error: ' + proc.error.message);
    if (proc.status !== 0) throw new Error('Engine exit ' + proc.status + ': ' + proc.stderr);

    const output = (proc.stdout || '').trim();
    if (!output) throw new Error('Engine produced no output');

    return JSON.parse(output);
}

// ============================================================
// Routes
// ============================================================

// ---- Health check ----
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Kōrobin API is running' });
});

// ---- GET /cities ----
app.get('/cities', (req, res) => {
    try {
        const cities = db.prepare('SELECT * FROM Cities ORDER BY name').all();
        res.json({ cities });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- GET /roads ----
app.get('/roads', (req, res) => {
    try {
        const roads = db.prepare('SELECT * FROM Roads ORDER BY id').all();
        res.json({ roads });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- GET /drivers ----
app.get('/drivers', (req, res) => {
    try {
        const drivers = db.prepare('SELECT * FROM Drivers ORDER BY name').all();
        res.json({ drivers });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- GET /deliveries ----
app.get('/deliveries', (req, res) => {
    try {
        const deliveries = db.prepare('SELECT * FROM Deliveries ORDER BY id DESC LIMIT 50').all();
        res.json({ deliveries });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /addCity ----
app.post('/addCity', (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim())
        return res.status(400).json({ error: 'City name is required' });
    try {
        db.prepare('INSERT OR IGNORE INTO Cities (name) VALUES (?)').run(name.trim());
        res.json({ success: true, message: `City '${name}' added.` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /addRoad ----
app.post('/addRoad', (req, res) => {
    const { source_city, destination_city, distance, travel_time, fuel_cost } = req.body;
    if (!source_city || !destination_city || distance == null)
        return res.status(400).json({ error: 'source_city, destination_city, distance required' });
    try {
        db.prepare(
            'INSERT INTO Roads (source_city, destination_city, distance, travel_time, fuel_cost) VALUES (?,?,?,?,?)'
        ).run(source_city, destination_city,
              parseFloat(distance), parseFloat(travel_time)||0, parseFloat(fuel_cost)||0);
        res.json({ success: true, message: `Road ${source_city}→${destination_city} added.` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /deleteCity ----
app.post('/deleteCity', (req, res) => {
    const { name } = req.body;
    try {
        db.prepare('DELETE FROM Roads WHERE source_city=? OR destination_city=?').run(name, name);
        db.prepare('DELETE FROM Cities WHERE name=?').run(name);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /shortestPath ----
app.post('/shortestPath', (req, res) => {
    const { source, destination } = req.body;
    if (!source || !destination)
        return res.status(400).json({ error: 'source and destination required' });
    try {
        const result = runEngine({ command: 'shortestPath', source, destination });
        // Persist delivery record
        if (result.reachable) {
            db.prepare(
                'INSERT INTO Deliveries (source, destination, priority) VALUES (?,?,1)'
            ).run(source, destination);
        }
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /multiStopRoute ----
app.post('/multiStopRoute', (req, res) => {
    const { source, stops } = req.body;
    if (!source || !Array.isArray(stops) || stops.length === 0)
        return res.status(400).json({ error: 'source and stops[] required' });
    try {
        const result = runEngine({ command: 'multiStopRoute', source, stops });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /assignDriver ----
app.post('/assignDriver', (req, res) => {
    const { deliveries } = req.body; // [{source, destination}, ...]
    if (!Array.isArray(deliveries) || deliveries.length === 0)
        return res.status(400).json({ error: 'deliveries[] required' });

    try {
        // Get active drivers from DB
        const drivers = db.prepare(
            'SELECT name FROM Drivers WHERE availability=1 ORDER BY assigned_deliveries ASC'
        ).all().map(d => d.name);

        if (drivers.length === 0)
            return res.status(400).json({ error: 'No available drivers' });

        const sources      = deliveries.map(d => d.source);
        const destinations = deliveries.map(d => d.destination);

        const result = runEngine({
            command: 'assignDriver',
            drivers,
            sources,
            destinations
        });

        // Update driver delivery counts in DB
        if (result.assignments) {
            const updateStmt = db.prepare(
                'UPDATE Drivers SET assigned_deliveries = assigned_deliveries + ? WHERE name = ?'
            );
            for (const a of result.assignments) {
                updateStmt.run(a.totalDeliveries, a.driver);
                // Persist each delivery
                if (a.routes) {
                    for (const route of a.routes) {
                        const [src, dst] = route.split('→');
                        db.prepare(
                            'INSERT INTO Deliveries (source, destination, priority, assigned_driver) VALUES (?,?,1,?)'
                        ).run(src || '', dst || '', a.driver);
                    }
                }
            }
        }

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /bfsCheck ----
app.post('/bfsCheck', (req, res) => {
    const { source, destination } = req.body;
    try {
        const result = runEngine({ command: 'bfsCheck', source, destination });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /bfsTraversal ----
app.post('/bfsTraversal', (req, res) => {
    const { source } = req.body;
    try {
        const result = runEngine({ command: 'bfsTraversal', source });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- POST /dfsTraversal ----
app.post('/dfsTraversal', (req, res) => {
    const { source } = req.body;
    try {
        const result = runEngine({ command: 'dfsTraversal', source });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ---- Reset driver loads (for demo) ----
app.post('/resetDrivers', (req, res) => {
    db.prepare('UPDATE Drivers SET assigned_deliveries=0, availability=1').run();
    res.json({ success: true });
});

// ============================================================
// Start server
// ============================================================
app.listen(PORT, () => {
    console.log(`\n🚀 Kōrobin API running on http://localhost:${PORT}`);
    console.log(`   Frontend: http://localhost:${PORT}/index.html`);
    console.log(`   Press Ctrl+C to stop.\n`);
});
