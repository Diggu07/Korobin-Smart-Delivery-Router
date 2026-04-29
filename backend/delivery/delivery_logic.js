const db = require('../db/database');

// scheduler.js logic
function getPendingQueue() {
  const priorityMap = { 'high': 3, 'medium': 2, 'low': 1 };
  const deliveries = db.prepare("SELECT * FROM deliveries WHERE status = 'pending'").all();
  return deliveries.sort((a, b) => priorityMap[b.priority] - priorityMap[a.priority]);
}

// driver_assign.js logic
const { buildGraph } = require('../graph/adjacency_list');
const { dijkstra } = require('../algorithms/dijkstra');

function assignAllDeliveries() {
  const queue = getPendingQueue();
  const drivers = db.prepare("SELECT * FROM drivers").all();
  
  if (drivers.length === 0) return { assigned_count: 0, results: [] };

  const graph = buildGraph();
  const results = [];
  let assigned_count = 0;

  for (const delivery of queue) {
    let bestDriver = null;
    let minScore = Infinity;

    for (const driver of drivers) {
      let distance = 0;
      if (driver.current_city !== delivery.source) {
        const route = dijkstra(graph, driver.current_city, delivery.source);
        distance = route ? route.total_km : 5000; // Penalty for no path
      }

      // Proximity-Aware Scoring: Load weighted more than distance
      // Score = (Load * 50) + Distance
      const score = (driver.load * 50) + distance;

      if (score < minScore) {
        minScore = score;
        bestDriver = driver;
      }
    }

    if (bestDriver) {
      db.prepare("UPDATE deliveries SET assigned_driver = ?, status = 'assigned' WHERE id = ?")
        .run(bestDriver.name, delivery.id);
      
      // Update driver to their new location (the delivery destination)
      db.prepare("UPDATE drivers SET load = load + 1, current_city = ? WHERE id = ?")
        .run(delivery.destination, bestDriver.id);
      
      bestDriver.load++;
      bestDriver.current_city = delivery.destination;
      
      results.push({ delivery_id: delivery.id, driver_name: bestDriver.name });
      assigned_count++;
    }
  }

  return { assigned_count, results };
}

// cost_estimator.js logic
function estimateRouteCost(cityPath) {
  let total_km = 0;
  let total_hrs = 0;
  let total_inr = 0;

  for (let i = 0; i < cityPath.length - 1; i++) {
    const from = cityPath[i];
    const to = cityPath[i + 1];
    const road = db.prepare("SELECT * FROM roads WHERE from_city = ? AND to_city = ?")
                   .get(from, to);
    
    if (road) {
      total_km += road.distance_km;
      total_hrs += road.travel_time_hrs;
      total_inr += road.fuel_cost_inr;
    }
  }

  return { total_km, total_hrs, total_inr };
}

module.exports = { getPendingQueue, assignAllDeliveries, estimateRouteCost };
