// ============================================================
// server.js  –  Kōrobin REST API Bridge
// Express + better-sqlite3 + C++ child process
// Port: 3000
// ============================================================

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const Database = require('better-sqlite3');
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// ---- Middleware ----
app.use(cors());
app.use(bodyParser.json());

// Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// ============================================================
// Database setup
// ============================================================
const DB_PATH = path.join(__dirname, '../database/korobin.db');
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
// ============================================================
const ENGINE_PATH = path.join(__dirname, '../backend/korobin.exe');

function runEngine(payload) {
    const cities = db.prepare('SELECT name FROM Cities').all().map(r => r.name);
    const roads = db.prepare(
        'SELECT source_city as [from], destination_city as [to], distance, travel_time as travelTime, fuel_cost as fuelCost FROM Roads'
    ).all();

    const fullPayload = { ...payload, cities, roads };
    const proc = spawnSync(ENGINE_PATH, [], {
        input: JSON.stringify(fullPayload),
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
// API Routes (Prefixed with /api)
// ============================================================
const api = express.Router();

api.get('/health', (req, res) => res.json({ status: 'ok' }));

// Cities
api.get('/cities', (req, res) => {
    const cities = db.prepare('SELECT * FROM Cities ORDER BY name').all();
    res.json(cities);
});

api.post('/cities', (req, res) => {
    const { name, lat, lng, type = 'city' } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    try {
        const info = db.prepare('INSERT INTO Cities (name, lat, lng, type) VALUES (?, ?, ?, ?)')
                       .run(name.trim(), lat, lng, type);
        res.json({ id: info.lastInsertRowid, success: true });
    } catch (err) { res.status(400).json({ error: err.message }); }
});

api.delete('/cities/:id', (req, res) => {
    const city = db.prepare('SELECT name FROM Cities WHERE id = ?').get(req.params.id);
    if (city) {
        db.prepare('DELETE FROM Roads WHERE source_city=? OR destination_city=?').run(city.name, city.name);
        db.prepare('DELETE FROM Cities WHERE id=?').run(req.params.id);
    }
    res.json({ success: true });
});

// Roads
api.get('/roads', (req, res) => {
    const roads = db.prepare('SELECT * FROM Roads ORDER BY id').all();
    res.json(roads);
});

api.post('/roads', (req, res) => {
    const { source_city, destination_city, distance, travel_time, fuel_cost } = req.body;
    try {
        db.prepare('INSERT INTO Roads (source_city, destination_city, distance, travel_time, fuel_cost) VALUES (?,?,?,?,?)')
          .run(source_city, destination_city, parseFloat(distance), parseFloat(travel_time)||0, parseFloat(fuel_cost)||0);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

api.delete('/roads/:id', (req, res) => {
    db.prepare('DELETE FROM Roads WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

// Drivers
api.get('/drivers', (req, res) => {
    const drivers = db.prepare('SELECT * FROM Drivers ORDER BY name').all();
    res.json(drivers);
});

api.post('/drivers', (req, res) => {
    const { name } = req.body;
    try {
        db.prepare('INSERT INTO Drivers (name) VALUES (?)').run(name.trim());
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

api.delete('/drivers/:id', (req, res) => {
    db.prepare('DELETE FROM Drivers WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

api.put('/drivers/reset-loads', (req, res) => {
    db.prepare('UPDATE Drivers SET assigned_deliveries=0, load=0, availability=1').run();
    db.prepare("UPDATE Deliveries SET assigned_driver = NULL, status = 'pending'").run();
    res.json({ success: true });
});

// Deliveries
api.get('/deliveries', (req, res) => {
    const deliveries = db.prepare('SELECT * FROM Deliveries ORDER BY id DESC').all();
    res.json(deliveries);
});

api.post('/deliveries', (req, res) => {
    const { source, destination, priority } = req.body;
    try {
        const result = db.prepare('INSERT INTO Deliveries (source, destination, priority) VALUES (?,?,?)')
                         .run(source, destination, priority || 'medium');
        res.json({ success: true, id: result.lastInsertRowid });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

api.delete('/deliveries/clear', (req, res) => {
    db.prepare('DELETE FROM Deliveries').run();
    db.prepare('UPDATE Drivers SET assigned_deliveries=0, load=0').run();
    res.json({ success: true });
});

api.delete('/deliveries/:id', (req, res) => {
    const delivery = db.prepare('SELECT assigned_driver FROM Deliveries WHERE id = ?').get(req.params.id);
    if (delivery && delivery.assigned_driver) {
        db.prepare('UPDATE Drivers SET load = load - 1 WHERE name = ?').run(delivery.assigned_driver);
    }
    db.prepare('DELETE FROM Deliveries WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

api.post('/deliveries/assign', (req, res) => {
    try {
        const pending = db.prepare("SELECT * FROM Deliveries WHERE status = 'pending'").all();
        const drivers = db.prepare('SELECT name FROM Drivers WHERE availability=1').all().map(d => d.name);
        if (pending.length === 0 || drivers.length === 0) return res.status(400).json({ error: 'No pending deliveries or drivers' });

        const result = runEngine({
            command: 'assignDriver',
            drivers,
            sources: pending.map(d => d.source),
            destinations: pending.map(d => d.destination)
        });

        if (result.assignments) {
            const updateDriver = db.prepare('UPDATE Drivers SET load = load + ? WHERE name = ?');
            const updateDel = db.prepare('UPDATE Deliveries SET assigned_driver = ?, status = "assigned" WHERE source = ? AND destination = ? AND status = "pending"');
            for (const a of result.assignments) {
                updateDriver.run(a.totalDeliveries, a.driver);
                if (a.routes) {
                    for (const route of a.routes) {
                        const [src, dst] = route.split('→');
                        updateDel.run(a.driver, src.trim(), dst.trim());
                    }
                }
            }
        }
        res.json(result);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Routing
api.post('/route/shortest', (req, res) => {
    try {
        res.json(runEngine({ command: 'shortestPath', ...req.body }));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

api.post('/route/multi-stop', (req, res) => {
    try {
        res.json(runEngine({ command: 'multiStopRoute', source: req.body.depot, stops: req.body.stops }));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.use('/api', api);

// Serve frontend files (Bottom of stack)
app.use(express.static(path.join(__dirname, '../frontend')));

app.listen(PORT, () => {
    console.log(`\n🚀 Kōrobin Real API running on http://localhost:${PORT}`);
    console.log(`   Admin Interface: http://localhost:${PORT}/index.html`);
});
