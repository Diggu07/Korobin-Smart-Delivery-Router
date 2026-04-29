const { dijkstra } = require('./dijkstra');

function greedyTSP(graph, depot, stops) {
  let current = depot;
  let unvisited = [...stops];
  const route = [depot];
  let total_km = 0;

  while (unvisited.length > 0) {
    let nearest = null;
    let minDist = Infinity;
    let nearestPath = null;

    for (const stop of unvisited) {
      const result = dijkstra(graph, current, stop);
      if (result && result.total_km < minDist) {
        minDist = result.total_km;
        nearest = stop;
        nearestPath = result.path;
      }
    }

    if (!nearest) break; // Cannot reach any more stops

    // Add path to route (excluding the start node of the path which is 'current')
    route.push(...nearestPath.slice(1));
    total_km += minDist;
    current = nearest;
    unvisited = unvisited.filter(s => s !== nearest);
  }

  // Return to depot
  const backToDepot = dijkstra(graph, current, depot);
  if (backToDepot) {
    route.push(...backToDepot.path.slice(1));
    total_km += backToDepot.total_km;
  }

  return { route, total_km };
}

module.exports = { greedyTSP };
