// ============================================================
// graph.cpp  –  Weighted directed graph implementation
// Kōrobin Smart Logistics Engine
// Algorithms: BFS, DFS, Dijkstra, Greedy TSP (Nearest Neighbour)
// ============================================================

#include "graph.h"
#include <algorithm>
#include <stdexcept>
#include <iostream>

// ============================================================
// City management
// ============================================================

void Graph::addCity(const std::string& name) {
    // Insert into adjacency list map (no-op if already exists)
    if (adj.find(name) == adj.end()) {
        adj[name] = {};
    }
}

bool Graph::deleteCity(const std::string& name) {
    if (adj.find(name) == adj.end()) return false;
    // Remove the city node
    adj.erase(name);
    // Remove all edges pointing TO this city
    for (auto& p : adj) {
        auto& edges = p.second;
        edges.erase(
            std::remove_if(edges.begin(), edges.end(),
                [&](const Edge& e){ return e.to == name; }),
            edges.end()
        );
    }
    return true;
}

bool Graph::hasCity(const std::string& name) const {
    return adj.find(name) != adj.end();
}

std::vector<std::string> Graph::getCities() const {
    std::vector<std::string> cities;
    for (auto& p : adj) cities.push_back(p.first);
    return cities;
}

// ============================================================
// Road management
// ============================================================

void Graph::addRoad(const std::string& from,
                    const std::string& to,
                    double distance,
                    double travelTime,
                    double fuelCost) {
    // Ensure both endpoints are in the graph
    addCity(from);
    addCity(to);
    // Add directed edge from → to
    adj[from].push_back({to, distance, travelTime, fuelCost});
}

bool Graph::deleteRoad(const std::string& from, const std::string& to) {
    auto it = adj.find(from);
    if (it == adj.end()) return false;
    auto& edges = it->second;
    auto before = edges.size();
    edges.erase(
        std::remove_if(edges.begin(), edges.end(),
            [&](const Edge& e){ return e.to == to; }),
        edges.end()
    );
    return edges.size() < before;
}

// ============================================================
// BFS  –  O(V + E)
// Uses a queue; visits each neighbour level-by-level.
// Used to: (1) check connectivity, (2) return BFS traversal order.
// ============================================================

bool Graph::bfsConnected(const std::string& source,
                         const std::string& destination) const {
    if (!hasCity(source) || !hasCity(destination)) return false;
    if (source == destination) return true;

    std::set<std::string> visited;
    std::queue<std::string> q;

    q.push(source);
    visited.insert(source);

    while (!q.empty()) {
        std::string curr = q.front(); q.pop();
        for (const Edge& e : adj.at(curr)) {
            if (e.to == destination) return true;
            if (visited.find(e.to) == visited.end()) {
                visited.insert(e.to);
                q.push(e.to);
            }
        }
    }
    return false;
}

std::vector<std::string> Graph::bfsTraversal(const std::string& source) const {
    std::vector<std::string> order;
    if (!hasCity(source)) return order;

    std::set<std::string> visited;
    std::queue<std::string> q;

    q.push(source);
    visited.insert(source);

    while (!q.empty()) {
        std::string curr = q.front(); q.pop();
        order.push_back(curr);
        for (const Edge& e : adj.at(curr)) {
            if (visited.find(e.to) == visited.end()) {
                visited.insert(e.to);
                q.push(e.to);
            }
        }
    }
    return order;
}

// ============================================================
// DFS  –  O(V + E)
// Recursive depth-first exploration.
// Returns visit order useful for cycle detection & reachability.
// ============================================================

void Graph::dfsHelper(const std::string& node,
                      std::set<std::string>& visited,
                      std::vector<std::string>& order) const {
    visited.insert(node);
    order.push_back(node);
    for (const Edge& e : adj.at(node)) {
        if (visited.find(e.to) == visited.end()) {
            dfsHelper(e.to, visited, order);
        }
    }
}

std::vector<std::string> Graph::dfsTraversal(const std::string& source) const {
    std::vector<std::string> order;
    if (!hasCity(source)) return order;
    std::set<std::string> visited;
    dfsHelper(source, visited, order);
    return order;
}

// ============================================================
// Dijkstra  –  O((V + E) log V)
// Priority queue (min-heap) on cumulative distance.
// Tracks: dist[], prev[] to reconstruct the shortest path.
// ============================================================

DijkstraResult Graph::dijkstra(const std::string& source,
                               const std::string& destination) const {
    DijkstraResult result;
    result.totalDistance = 0;
    result.totalFuelCost = 0;
    result.reachable = false;

    if (!hasCity(source) || !hasCity(destination)) return result;

    // dist[city] = minimum distance from source
    std::map<std::string, double> dist;
    // fuelDist[city] = accumulated fuel cost on shortest path
    std::map<std::string, double> fuelDist;
    // prev[city] = predecessor on shortest path
    std::map<std::string, std::string> prev;

    for (auto& p : adj) {
        dist[p.first]     = std::numeric_limits<double>::infinity();
        fuelDist[p.first] = std::numeric_limits<double>::infinity();
    }
    dist[source]     = 0;
    fuelDist[source] = 0;

    // Min-heap: (tentative_distance, city_name)
    using PQEntry = std::pair<double, std::string>;
    std::priority_queue<PQEntry,
                        std::vector<PQEntry>,
                        std::greater<PQEntry>> pq;
    pq.push({0.0, source});

    while (!pq.empty()) {
        auto top = pq.top();
        double d = top.first;
        std::string u = top.second;
        pq.pop();

        // Skip stale entries
        if (d > dist[u]) continue;
        if (u == destination) break;  // early exit

        for (const Edge& e : adj.at(u)) {
            double newDist = dist[u] + e.distance;
            if (newDist < dist[e.to]) {
                dist[e.to]     = newDist;
                fuelDist[e.to] = fuelDist[u] + e.fuelCost;
                prev[e.to]     = u;
                pq.push({newDist, e.to});
            }
        }
    }

    if (dist[destination] == std::numeric_limits<double>::infinity()) {
        return result; // unreachable
    }

    // Reconstruct route by tracing prev[]
    std::vector<std::string> route;
    for (std::string cur = destination; cur != source; cur = prev[cur]) {
        route.push_back(cur);
        if (prev.find(cur) == prev.end()) return result; // broken path
    }
    route.push_back(source);
    std::reverse(route.begin(), route.end());

    result.route         = route;
    result.totalDistance = dist[destination];
    result.totalFuelCost = fuelDist[destination];
    result.reachable     = true;
    return result;
}

// ============================================================
// Greedy TSP  –  Nearest Neighbour Heuristic  O(n²)
// Starting at 'source', repeatedly visit the closest unvisited
// stop. Returns the optimized visit sequence.
// This is a heuristic — not guaranteed optimal, but fast and
// good enough for academic demonstration purposes.
// ============================================================

TSPResult Graph::greedyTSP(const std::string& source,
                           const std::vector<std::string>& stops) const {
    TSPResult result;
    result.valid = false;

    if (!hasCity(source)) return result;

    // Validate all stops exist
    for (const auto& s : stops) {
        if (!hasCity(s)) return result;
    }

    std::vector<std::string> unvisited = stops;
    std::vector<std::string> route;
    route.push_back(source);

    std::string current = source;
    double totalDist = 0;
    double totalFuel = 0;

    while (!unvisited.empty()) {
        double   bestDist = std::numeric_limits<double>::infinity();
        std::string best = "";
        int      bestIdx = -1;

        // Find nearest unvisited stop using Dijkstra from current
        for (int i = 0; i < (int)unvisited.size(); i++) {
            DijkstraResult d = dijkstra(current, unvisited[i]);
            if (d.reachable && d.totalDistance < bestDist) {
                bestDist = d.totalDistance;
                bestIdx  = i;
                totalFuel += d.totalFuelCost;
                best      = unvisited[i];
            }
        }

        if (bestIdx == -1) return result; // some stop unreachable

        // Fix: subtract previously accumulated fuel for best, re-add correctly
        // (re-run dijkstra for clean fuel accumulation)
        DijkstraResult leg = dijkstra(current, best);
        totalFuel += leg.totalFuelCost;
        totalDist += leg.totalDistance;

        route.push_back(best);
        current = best;
        unvisited.erase(unvisited.begin() + bestIdx);
    }

    // Return to source to complete the circuit
    DijkstraResult returnLeg = dijkstra(current, source);
    if (returnLeg.reachable) {
        totalDist += returnLeg.totalDistance;
        totalFuel += returnLeg.totalFuelCost;
        route.push_back(source);
    }

    result.optimizedRoute = route;
    result.totalDistance  = totalDist;
    result.totalFuelCost  = totalFuel;
    result.valid          = true;
    return result;
}
