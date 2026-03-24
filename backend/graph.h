#pragma once
// ============================================================
// graph.h  –  Weighted directed graph (adjacency list)
// Korobin Smart Logistics Engine
// ============================================================

#include <string>
#include <vector>
#include <map>
#include <set>
#include <queue>
#include <limits>

// ---- Edge: one directed connection from a city ----
struct Edge {
    std::string to;
    double distance;   // km
    double travelTime; // hours
    double fuelCost;   // INR
};

// ---- DijkstraResult returned to the API ----
struct DijkstraResult {
    std::vector<std::string> route;
    double totalDistance;
    double totalFuelCost;
    bool   reachable;
};

// ---- TSP result ----
struct TSPResult {
    std::vector<std::string> optimizedRoute;
    double totalDistance;
    double totalFuelCost;
    bool   valid;
};

// ---- DriverAssignment result ----
struct DriverAssignment {
    std::string driverName;
    std::string route;          // CSV of cities
    int totalDeliveries;
};

// ============================================================
// Graph class
// ============================================================
class Graph {
public:
    // ---- City management ----
    void addCity(const std::string& name);
    bool deleteCity(const std::string& name);
    bool hasCity(const std::string& name) const;
    std::vector<std::string> getCities() const;

    // ---- Road management ----
    void addRoad(const std::string& from,
                 const std::string& to,
                 double distance,
                 double travelTime,
                 double fuelCost);
    bool deleteRoad(const std::string& from, const std::string& to);

    // ---- BFS: check connectivity ----
    // Returns true if 'destination' is reachable from 'source'
    bool bfsConnected(const std::string& source,
                      const std::string& destination) const;

    // BFS traversal order from source
    std::vector<std::string> bfsTraversal(const std::string& source) const;

    // ---- DFS: traversal structure ----
    std::vector<std::string> dfsTraversal(const std::string& source) const;

    // ---- Dijkstra: shortest path by distance ----
    DijkstraResult dijkstra(const std::string& source,
                            const std::string& destination) const;

    // ---- Greedy TSP heuristic: nearest-neighbour ----
    // Starts at 'source', visits all 'stops', returns to source.
    TSPResult greedyTSP(const std::string& source,
                        const std::vector<std::string>& stops) const;

private:
    // adjacency list: city name → list of edges
    std::map<std::string, std::vector<Edge>> adj;

    // helper: DFS recursive
    void dfsHelper(const std::string& node,
                   std::set<std::string>& visited,
                   std::vector<std::string>& order) const;
};
