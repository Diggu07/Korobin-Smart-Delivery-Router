const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { assignAllDeliveries } = require('../delivery/delivery_logic');

console.log("Management routes initialized...");

// Deliveries
router.get('/deliveries', (req, res) => {
  try {
    const data = db.prepare('SELECT * FROM deliveries').all();
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deliveries', (req, res) => {
  const { source, destination, priority } = req.body;
  try {
    db.prepare('INSERT INTO deliveries (source, destination, priority) VALUES (?, ?, ?)')
      .run(source, destination, priority);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deliveries/assign', (req, res) => {
  try {
    const result = assignAllDeliveries();
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Drivers
router.get('/drivers', (req, res) => {
  try {
    const data = db.prepare('SELECT * FROM drivers').all();
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/drivers', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  try {
    db.prepare('INSERT INTO drivers (name) VALUES (?)').run(name);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/drivers/:id', (req, res) => {
  const { id } = req.params;
  console.log(`DELETE /drivers/${id}`);
  try {
    const driver = db.prepare('SELECT name FROM drivers WHERE id = ?').get(id);
    if (driver) {
      db.prepare("UPDATE deliveries SET assigned_driver = NULL, status = 'pending' WHERE assigned_driver = ?")
        .run(driver.name);
      db.prepare('DELETE FROM drivers WHERE id = ?').run(id);
    }
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/drivers/reset-loads', (req, res) => {
  try {
    db.prepare('UPDATE drivers SET load = 0').run();
    db.prepare("UPDATE deliveries SET assigned_driver = NULL, status = 'pending'").run();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Extra cleanup
router.delete('/deliveries/clear', (req, res) => {
  console.log("DELETE /deliveries/clear");
  try {
    db.prepare('DELETE FROM deliveries').run();
    db.prepare('UPDATE drivers SET load = 0').run();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/deliveries/:id', (req, res) => {
  const { id } = req.params;
  console.log(`DELETE /deliveries/${id}`);
  try {
    const delivery = db.prepare('SELECT assigned_driver FROM deliveries WHERE id = ?').get(id);
    if (delivery && delivery.assigned_driver) {
      db.prepare('UPDATE drivers SET load = load - 1 WHERE name = ?').run(delivery.assigned_driver);
    }
    db.prepare('DELETE FROM deliveries WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (e) { 
    console.error("Delete error:", e);
    res.status(500).json({ error: e.message }); 
  }
});

module.exports = router;
