const express = require('express');
const router = express.Router();
const db = require('../db/database');

const { getRealWorldMetrics } = require('../delivery/osrm_service');

router.get('/calculate', async (req, res) => {
  const { from, to } = req.query;
  const fromCity = db.prepare('SELECT lat, lng FROM cities WHERE name = ?').get(from);
  const toCity = db.prepare('SELECT lat, lng FROM cities WHERE name = ?').get(to);

  if (!fromCity || !toCity) return res.status(400).json({ error: "Cities not found" });

  const metrics = await getRealWorldMetrics(fromCity.lat, fromCity.lng, toCity.lat, toCity.lng);
  if (!metrics) return res.status(500).json({ error: "Calculation failed" });

  res.json(metrics);
});

router.get('/', (req, res) => {
  const roads = db.prepare('SELECT * FROM roads').all();
  res.json(roads);
});

router.post('/', (req, res) => {
  const { from_city, to_city, distance_km, travel_time_hrs, fuel_cost_inr, bidirectional } = req.body;
  
  const insert = db.prepare(`
    INSERT INTO roads (from_city, to_city, distance_km, travel_time_hrs, fuel_cost_inr) 
    VALUES (?, ?, ?, ?, ?)
  `);

  try {
    insert.run(from_city, to_city, distance_km, travel_time_hrs, fuel_cost_inr);
    if (bidirectional) {
      insert.run(to_city, from_city, distance_km, travel_time_hrs, fuel_cost_inr);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM roads WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
