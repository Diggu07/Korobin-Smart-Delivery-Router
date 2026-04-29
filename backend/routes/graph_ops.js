const express = require('express');
const router = express.Router();
const { buildGraph } = require('../graph/adjacency_list');
const { bfs, dfs } = require('../graph/bfs_dfs');

router.post('/connectivity', (req, res) => {
  const { source } = req.body;
  if (!source) return res.status(400).json({ error: "Source city required" });
  
  const graph = buildGraph();
  const reachable = bfs(graph, source);
  res.json({ reachable, count: reachable.length });
});

router.post('/traverse', (req, res) => {
  const { source, method } = req.body;
  if (!source) return res.status(400).json({ error: "Source city required" });
  
  const graph = buildGraph();
  const order = (method === 'dfs') ? dfs(graph, source) : bfs(graph, source);
  res.json({ order });
});

module.exports = router;
