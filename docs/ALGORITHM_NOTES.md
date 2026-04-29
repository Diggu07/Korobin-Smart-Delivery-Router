# Korobin Algorithm Notes

## 1. Dijkstra's Algorithm
- **Purpose**: Find shortest distance between two cities.
- **Complexity**: O((V + E) log V).
- **Implementation**: Uses a priority queue to explore minimum distance nodes first.

## 2. Breadth-First Search (BFS)
- **Purpose**: Connectivity check (verify reachable cities).
- **Complexity**: O(V + E).
- **Implementation**: Level-order traversal using a queue.

## 3. Depth-First Search (DFS)
- **Purpose**: Graph traversal and route exploration.
- **Complexity**: O(V + E).
- **Implementation**: Stack-based traversal to explore deep paths.

## 4. Greedy TSP (Nearest Neighbor)
- **Purpose**: Multi-stop route optimization.
- **Complexity**: O(n^2) where n = number of stops.
- **Implementation**: At each stop, moves to the nearest unvisited neighbor.

## 5. Greedy Load Balancing
- **Purpose**: Assign deliveries to drivers.
- **Complexity**: O(n log d) where n = deliveries, d = drivers.
- **Implementation**: Assigns tasks to the driver with the current minimum workload.
