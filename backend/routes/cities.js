const express = require('express');
const router = express.Router();
const db = require('../db/database');

router.get('/', (req, res) => {
  const cities = db.prepare('SELECT * FROM cities').all();
  res.json(cities);
});

router.post('/', (req, res) => {
  console.log("POST /cities body:", req.body);
  const { name, lat, lng, type = 'city' } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  try {
    const info = db.prepare('INSERT INTO cities (name, lat, lng, type) VALUES (?, ?, ?, ?)')
                   .run(name, lat, lng, type);
    res.json({ id: info.lastInsertRowid, name, lat, lng, type });
  } catch (e) {
    res.status(400).json({ error: "Location already exists or DB error" });
  }
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const city = db.prepare('SELECT name FROM cities WHERE id = ?').get(id);
  if (city) {
    db.prepare('DELETE FROM roads WHERE from_city = ? OR to_city = ?').run(city.name, city.name);
  }
  db.prepare('DELETE FROM cities WHERE id = ?').run(id);
  res.json({ success: true });
});

module.exports = router;
