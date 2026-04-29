const db = require('../db/database');

function buildGraph() {
  const roads = db.prepare('SELECT * FROM roads').all();
  const graph = {};

  for (const road of roads) {
    if (!graph[road.from_city]) graph[road.from_city] = [];
    graph[road.from_city].push({
      to:             road.to_city,
      distance_km:    road.distance_km,
      travel_time_hrs: road.travel_time_hrs,
      fuel_cost_inr:  road.fuel_cost_inr
    });
  }

  return graph;
}

module.exports = { buildGraph };
