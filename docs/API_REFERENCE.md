# Korobin API Reference

## Cities
- `GET /api/cities`: List all cities.
- `POST /api/cities`: Create city `{ name, lat, lng }`.
- `DELETE /api/cities/:id`: Remove city.

## Roads
- `GET /api/roads`: List all roads.
- `POST /api/roads`: Create road `{ from_city, to_city, distance_km, ... }`.
- `DELETE /api/roads/:id`: Remove road.

## Graph Operations
- `POST /api/graph/connectivity`: Check reachable cities `{ source }`.
- `POST /api/graph/traverse`: BFS/DFS traversal `{ source, method }`.

## Routing
- `POST /api/route/shortest`: Dijkstra shortest path `{ source, destination }`.
- `POST /api/route/multi-stop`: Greedy TSP route `{ depot, stops }`.

## Management
- `GET /api/deliveries`: List all deliveries.
- `POST /api/deliveries`: Create delivery `{ source, destination, priority }`.
- `POST /api/deliveries/assign`: Run auto-assignment algorithm.
- `PUT /api/drivers/reset-loads`: Reset all driver workloads.
