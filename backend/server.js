const express = require('express');
const cors = require('cors');
const app = express();

const path = require('path');

app.use(cors());
app.use(express.json());

const db = require('./db/database');
const { assignAllDeliveries } = require('./delivery/delivery_logic');

// Super Logger
app.use((req, res, next) => {
  console.log(`>>> [${req.method}] ${req.url}`);
  next();
});

// Cities API
app.use('/api/cities', require('./routes/cities'));
app.use('/api/roads',  require('./routes/roads'));
app.use('/api/graph',  require('./routes/graph_ops'));
app.use('/api/route',  require('./routes/routing'));

// Management API
app.use('/api', require('./routes/management'));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Catch-all 
app.use((req, res) => {
  console.log(`[404] ${req.method} ${req.url}`);
  res.status(404).json({ error: "Route not found" });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Kōrobin Server HARD-FIX running on http://localhost:${PORT}\n`);
});
