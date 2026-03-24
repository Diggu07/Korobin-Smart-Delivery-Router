# 🚚 Kōrobin – Smart Logistics & Delivery Optimization System

> **Phase-2 Academic Prototype** | DAA Project | C++ · Node.js · SQLite · HTML/CSS/JS

---

## Features

| Module | Algorithms / Tech |
|--------|------------------|
| **Graph Engine (C++)** | Weighted adjacency list, BFS, DFS, Dijkstra, Greedy TSP |
| **REST API** | Express.js bridge spawning the C++ engine |
| **Database** | SQLite (8 cities, 12 roads, 4 drivers seeded) |
| **Frontend** | 3-page dashboard with Chart.js charts |

---

## Project Structure

```
korobin-2/
├── backend/
│   ├── graph.h              # Graph class header
│   ├── graph.cpp            # BFS, DFS, Dijkstra, Greedy TSP implementations
│   ├── main.cpp             # JSON I/O engine entry point
│   └── Makefile             # Build system (MinGW g++)
├── api/
│   ├── server.js            # Express REST API (9 endpoints)
│   └── package.json
├── database/
│   └── schema.sql           # SQLite schema + sample data
└── frontend/
    ├── index.html           # Page 1: Graph Management
    ├── route.html           # Page 2: Route Optimization
    ├── dashboard.html       # Page 3: Delivery Analytics
    ├── style.css            # Premium dark theme
    └── app.js               # Shared fetch/toast utilities
```

---

## Quick Start

### Prerequisites
- **MinGW g++** (for C++ compilation) — install from [WinLibs](https://winlibs.com/) or via MSYS2
- **Node.js 18+** — [nodejs.org](https://nodejs.org)

### Step 1 – Compile C++ Engine

```powershell
cd d:\Korobin\korobin-2\backend
g++ -o korobin.exe main.cpp graph.cpp -std=c++17 -O2
```

Verify:
```powershell
echo '{"command":"bfsTraversal","source":"Delhi","cities":["Delhi","Agra"],"roads":[{"from":"Delhi","to":"Agra","distance":210,"travelTime":3.5,"fuelCost":1600}]}' | .\korobin.exe
```

### Step 2 – Install Node.js Dependencies & Start API

```powershell
cd d:\Korobin\korobin-2\api
npm install
node server.js
```

Server starts at **http://localhost:3000**  
The SQLite database is auto-seeded from `database/schema.sql` on first run.

### Step 3 – Open the Frontend

Navigate in your browser:
- **Graph Management**: http://localhost:3000/index.html
- **Route Optimization**: http://localhost:3000/route.html
- **Analytics Dashboard**: http://localhost:3000/dashboard.html

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cities` | List all cities |
| GET | `/roads` | List all roads |
| GET | `/drivers` | List all drivers |
| GET | `/deliveries` | Recent deliveries |
| POST | `/addCity` | Add a city `{ name }` |
| POST | `/addRoad` | Add a road `{ source_city, destination_city, distance, travel_time, fuel_cost }` |
| POST | `/shortestPath` | Dijkstra `{ source, destination }` |
| POST | `/multiStopRoute` | Greedy TSP `{ source, stops[] }` |
| POST | `/assignDriver` | Driver assignment `{ deliveries[] }` |
| POST | `/bfsCheck` | BFS connectivity `{ source, destination }` |
| POST | `/bfsTraversal` | BFS order `{ source }` |
| POST | `/dfsTraversal` | DFS order `{ source }` |
| POST | `/resetDrivers` | Reset driver loads |

---

## Sample API Test (PowerShell)

```powershell
# Shortest path
Invoke-RestMethod -Method Post -Uri http://localhost:3000/shortestPath `
  -Body '{"source":"Delhi","destination":"Agra"}' -ContentType application/json

# Multi-stop TSP
Invoke-RestMethod -Method Post -Uri http://localhost:3000/multiStopRoute `
  -Body '{"source":"Delhi","stops":["Noida","Agra","Mathura"]}' `
  -ContentType application/json

# Driver assignment
Invoke-RestMethod -Method Post -Uri http://localhost:3000/assignDriver `
  -Body '{"deliveries":[{"source":"Delhi","destination":"Agra"},{"source":"Noida","destination":"Kanpur"}]}' `
  -ContentType application/json
```

---

## Sample Cities & Roads (Pre-seeded)

**Cities:** Delhi, Noida, Ghaziabad, Agra, Jaipur, Lucknow, Kanpur, Mathura  
**Drivers:** Ravi Kumar, Priya Sharma, Amit Singh, Sunita Patel

| Route | Distance | Fuel Cost |
|-------|----------|-----------|
| Delhi → Noida | 20 km | ₹150 |
| Delhi → Agra | 210 km | ₹1600 |
| Delhi → Jaipur | 270 km | ₹2050 |
| Agra → Mathura | 58 km | ₹445 |
| Kanpur → Lucknow | 80 km | ₹615 |
| Delhi → Lucknow | 555 km | ₹4230 |

---

## Algorithm Details

### Dijkstra (Shortest Path)
- Uses a min-heap priority queue `O((V+E) log V)`  
- Tracks `dist[]` and `prev[]` arrays for path reconstruction  
- Returns: route array, total distance (km), total fuel cost (₹)

### BFS (Connectivity Check)
- Standard queue-based level-order traversal `O(V+E)`  
- Returns: connected boolean + traversal order

### DFS (Graph Traversal)
- Recursive depth-first search `O(V+E)`  
- Returns: visited city order

### Greedy TSP (Multi-Stop)
- Nearest-neighbour heuristic `O(n² × Dijkstra)`  
- Starts at depot, repeatedly visits closest unvisited stop  
- Returns: optimized route sequence + total distance/fuel

### Driver Assignment
- Greedy load-balancing: always assigns to the driver with fewest current deliveries  
- Updates SQLite `Drivers` table after each assignment
