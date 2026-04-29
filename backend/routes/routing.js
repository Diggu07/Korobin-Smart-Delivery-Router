const express = require('express');
const router = express.Router();
const { buildGraph } = require('../graph/adjacency_list');
const { dijkstra } = require('../algorithms/dijkstra');
const { greedyTSP } = require('../algorithms/greedy_tsp');
const { estimateRouteCost } = require('../delivery/delivery_logic');

const { measureTime } = require('../algorithms/performance');

router.post('/shortest', (req, res) => {
  const { source, destination } = req.body;
  const graph = buildGraph();
  
  const { result, duration_ms } = measureTime(dijkstra, graph, source, destination);
  
  if (!result) return res.status(404).json({ error: "No path found" });
  
  const costs = estimateRouteCost(result.path);
  res.json({ path: result.path, ...costs, duration_ms });
});

router.post('/multi-stop', (req, res) => {
  const { depot, stops } = req.body;
  const graph = buildGraph();
  
  const { result, duration_ms } = measureTime(greedyTSP, graph, depot, stops);
  res.json({ ...result, duration_ms });
});

module.exports = router;
