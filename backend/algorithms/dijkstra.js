function dijkstra(graph, source, destination) {
  const distances = {};
  const prev = {};
  const pq = []; // Simple priority queue (sorted array)

  const cities = Object.keys(graph);
  // Add destination to cities if not present as source
  const allCities = new Set(cities);
  for (const node in graph) {
    graph[node].forEach(edge => allCities.add(edge.to));
  }

  allCities.forEach(city => {
    distances[city] = Infinity;
    prev[city] = null;
  });

  distances[source] = 0;
  pq.push({ city: source, dist: 0 });

  while (pq.length > 0) {
    // Sort to get smallest distance
    pq.sort((a, b) => a.dist - b.dist);
    const { city: u, dist: d } = pq.shift();

    if (u === destination) break;
    if (d > distances[u]) continue;

    const neighbors = graph[u] || [];
    for (const edge of neighbors) {
      const v = edge.to;
      const weight = edge.distance_km;
      const alt = distances[u] + weight;

      if (alt < distances[v]) {
        distances[v] = alt;
        prev[v] = u;
        pq.push({ city: v, dist: alt });
      }
    }
  }

  if (distances[destination] === Infinity) return null;

  // Reconstruct
  const path = [];
  let curr = destination;
  while (curr) {
    path.unshift(curr);
    curr = prev[curr];
  }

  return { path, total_km: distances[destination] };
}

module.exports = { dijkstra };
