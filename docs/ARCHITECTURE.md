# Kōrobin System Architecture

## Overview
Kōrobin is a Smart Logistics system designed for delivery optimization. It uses graph-based modeling to find efficient routes and manage driver assignments.

## Technology Stack
- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+).
- **Backend**: Node.js, Express.js.
- **Database**: SQLite (better-sqlite3).
- **Icons**: Lucide Icons.

## System Components
1. **Graph Layer**: Represents city networks as weighted directed graphs.
2. **Algorithm Engine**: Implements Dijkstra (Shortest Path), BFS (Connectivity), DFS (Traversal), and Greedy TSP (Multi-stop).
3. **Delivery Manager**: Handles order priority queues and driver load balancing.
4. **API Bridge**: Connects the frontend UI to the backend logic.

## Data Model
- **Cities**: Nodes in the graph.
- **Roads**: Weighted edges (Distance, Time, Cost).
- **Drivers**: Workers with workload tracking.
- **Deliveries**: Tasks with source, destination, and priority.
