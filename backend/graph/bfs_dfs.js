// BFS for connectivity
function bfs(graph, source) {
  if (!graph[source]) return [source];
  const queue = [source];
  const visited = new Set([source]);
  
  while (queue.length > 0) {
    const city = queue.shift();
    const neighbors = graph[city] || [];
    for (const edge of neighbors) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return Array.from(visited);
}

// DFS for traversal
function dfs(graph, source) {
  if (!graph[source]) return [source];
  const stack = [source];
  const visited = new Set();
  const order = [];

  while (stack.length > 0) {
    const city = stack.pop();
    if (!visited.has(city)) {
      visited.add(city);
      order.push(city);
      const neighbors = graph[city] || [];
      // Push in reverse to maintain order if needed, but standard DFS is fine
      for (let i = neighbors.length - 1; i >= 0; i--) {
        stack.push(neighbors[i].to);
      }
    }
  }
  return order;
}

module.exports = { bfs, dfs };
