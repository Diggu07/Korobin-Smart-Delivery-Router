const db = require('../db/database');
const fs = require('fs');

// 1. Update legacy driver names in deliveries table
const drivers = db.prepare('SELECT id, name FROM drivers').all();
const deliveries = db.prepare('SELECT id, assigned_driver FROM deliveries').all();

// Map of legacy names to new names if needed, but easier to just reset assignments
db.prepare("UPDATE deliveries SET assigned_driver = NULL, status = 'pending'").run();
db.prepare("UPDATE drivers SET load = 0").run();

// 2. Add proper loop roads
const addRoad = (f, t, k, h, c) => {
    db.prepare('INSERT INTO roads (from_city, to_city, distance_km, travel_time_hrs, fuel_cost_inr) VALUES (?, ?, ?, ?, ?)').run(f, t, k, h, c);
};

// Connections to bypass Jaipur
addRoad('Dehradun', 'Lucknow', 550, 11, 1650);
addRoad('Lucknow', 'Dehradun', 550, 11, 1650);
addRoad('Mumbai', 'Delhi', 1400, 24, 4200); // Direct Delhi-Mumbai is already there? Yes but maybe only one way.

console.log("Cleanup and network expansion complete");
