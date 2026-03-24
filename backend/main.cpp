// ============================================================
// main.cpp  –  Kōrobin C++ Engine Entry Point
// Reads a JSON command from stdin, dispatches to algorithm,
// writes JSON result to stdout.
//
// JSON input format:
//   {"command": "shortestPath", "source": "Delhi", "destination": "Agra"}
//   {"command": "multiStopRoute", "source": "Delhi", "stops": ["Noida","Agra"]}
//   {"command": "bfsCheck", "source": "Delhi", "destination": "Lucknow"}
//   {"command": "bfsTraversal", "source": "Delhi"}
//   {"command": "dfsTraversal", "source": "Delhi"}
//   {"command": "assignDriver", "deliveries": [...], "drivers": [...]}
// ============================================================

#include "graph.h"
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
#include <map>
#include <climits>

// ============================================================
// Minimal JSON helpers (no external library dependency)
// ============================================================

// Escape a string for JSON output
std::string jsonStr(const std::string& s) {
    return "\"" + s + "\"";
}

// Build a JSON array of strings
std::string jsonArray(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        out += jsonStr(v[i]);
        if (i + 1 < v.size()) out += ",";
    }
    out += "]";
    return out;
}

// ---- Very lightweight JSON string value extractor ----
// Finds "key":"value" pattern (single string value)
std::string extractStr(const std::string& json, const std::string& key) {
    std::string search = "\"" + key + "\"";
    size_t pos = json.find(search);
    if (pos == std::string::npos) return "";
    pos = json.find(":", pos + search.size());
    if (pos == std::string::npos) return "";
    pos = json.find("\"", pos);
    if (pos == std::string::npos) return "";
    size_t start = pos + 1;
    size_t end   = json.find("\"", start);
    if (end == std::string::npos) return "";
    return json.substr(start, end - start);
}

// Extract array of strings for a key: "key":["a","b","c"]
std::vector<std::string> extractStrArray(const std::string& json,
                                         const std::string& key) {
    std::vector<std::string> result;
    std::string search = "\"" + key + "\"";
    size_t pos = json.find(search);
    if (pos == std::string::npos) return result;
    pos = json.find("[", pos);
    if (pos == std::string::npos) return result;
    size_t end = json.find("]", pos);
    if (end == std::string::npos) return result;
    std::string arr = json.substr(pos + 1, end - pos - 1);
    // Parse comma-separated quoted strings
    size_t i = 0;
    while (i < arr.size()) {
        size_t q1 = arr.find("\"", i);
        if (q1 == std::string::npos) break;
        size_t q2 = arr.find("\"", q1 + 1);
        if (q2 == std::string::npos) break;
        result.push_back(arr.substr(q1 + 1, q2 - q1 - 1));
        i = q2 + 1;
    }
    return result;
}

// ============================================================
// Load graph from embedded data passed via JSON
// JSON format:
// {
//   "cities": ["Delhi","Agra",...],
//   "roads":  [{"from":"Delhi","to":"Agra","distance":210,"travelTime":3.5,"fuelCost":1600},...]
// }
// ============================================================
void loadGraphFromJSON(Graph& g, const std::string& json) {
    // Load cities
    auto cities = extractStrArray(json, "cities");
    for (auto& c : cities) g.addCity(c);

    // Load roads: scan for {"from":... "to":... "distance":... ...}
    size_t pos = 0;
    while (true) {
        size_t start = json.find("{\"from\"", pos);
        if (start == std::string::npos) break;
        size_t end = json.find("}", start);
        if (end == std::string::npos) break;
        std::string road = json.substr(start, end - start + 1);
        // Replace single quotes if any
        std::string from      = extractStr(road, "from");
        std::string to        = extractStr(road, "to");
        std::string distStr   = extractStr(road, "distance");
        std::string timeStr   = extractStr(road, "travelTime");
        std::string fuelStr   = extractStr(road, "fuelCost");

        // For numeric fields the value isn't quoted – use number extractor
        auto extractNum = [&](const std::string& numJson,
                               const std::string& numKey) -> double {
            std::string k = "\"" + numKey + "\":";
            size_t p = numJson.find(k);
            if (p == std::string::npos) return 0.0;
            p += k.size();
            // skip whitespace
            while (p < numJson.size() && (numJson[p]==' '||numJson[p]=='\t')) p++;
            size_t e = p;
            while (e < numJson.size() && (std::isdigit(numJson[e])||numJson[e]=='.'||numJson[e]=='-')) e++;
            return std::stod(numJson.substr(p, e - p));
        };

        double dist = extractNum(road, "distance");
        double time = extractNum(road, "travelTime");
        double fuel = extractNum(road, "fuelCost");

        if (!from.empty() && !to.empty()) {
            g.addRoad(from, to, dist, time, fuel);
        }
        pos = end + 1;
    }
}

// ============================================================
// Driver assignment – greedy load-balancing
// Each delivery is assigned to the driver with fewest deliveries.
// ============================================================
struct Driver {
    std::string name;
    int load = 0;
    std::vector<std::string> deliveries; // "src→dst" strings
};

std::string assignDrivers(const std::string& json) {
    auto driverNames   = extractStrArray(json, "drivers");
    auto deliverySrcs  = extractStrArray(json, "sources");
    auto deliveryDsts  = extractStrArray(json, "destinations");

    if (driverNames.empty())
        return "{\"error\":\"No drivers provided\"}";

    std::vector<Driver> drivers;
    for (auto& n : driverNames) {
        Driver d; d.name = n; d.load = 0;
        drivers.push_back(d);
    }

    // Greedy: assign each delivery to least loaded driver
    size_t numDeliveries = std::min(deliverySrcs.size(), deliveryDsts.size());
    for (size_t i = 0; i < numDeliveries; i++) {
        int   minLoad = INT_MAX, minIdx = 0;
        for (int j = 0; j < (int)drivers.size(); j++) {
            if (drivers[j].load < minLoad) {
                minLoad = drivers[j].load;
                minIdx  = j;
            }
        }
        drivers[minIdx].load++;
        drivers[minIdx].deliveries.push_back(deliverySrcs[i] + "→" + deliveryDsts[i]);
    }

    // Build JSON response array
    std::string out = "{\"assignments\":[";
    for (size_t i = 0; i < drivers.size(); i++) {
        out += "{";
        out += "\"driver\":" + jsonStr(drivers[i].name) + ",";
        out += "\"totalDeliveries\":" + std::to_string(drivers[i].load) + ",";
        out += "\"routes\":" + jsonArray(drivers[i].deliveries);
        out += "}";
        if (i + 1 < drivers.size()) out += ",";
    }
    out += "]}";
    return out;
}

// ============================================================
// main
// ============================================================
int main() {
    // Read entire stdin
    std::string json, line;
    while (std::getline(std::cin, line)) json += line;

    std::string command = extractStr(json, "command");

    // Build graph from embedded data
    Graph g;
    loadGraphFromJSON(g, json);

    std::string result;

    // ---- Dispatch ----
    if (command == "shortestPath") {
        std::string src = extractStr(json, "source");
        std::string dst = extractStr(json, "destination");
        DijkstraResult r = g.dijkstra(src, dst);
        if (!r.reachable) {
            result = "{\"error\":\"No path found\",\"reachable\":false}";
        } else {
            result  = "{";
            result += "\"route\":"    + jsonArray(r.route)          + ",";
            result += "\"distance\":" + std::to_string(r.totalDistance) + ",";
            result += "\"fuelCost\":" + std::to_string(r.totalFuelCost) + ",";
            result += "\"reachable\":true";
            result += "}";
        }

    } else if (command == "multiStopRoute") {
        std::string src       = extractStr(json, "source");
        auto        stops     = extractStrArray(json, "stops");
        TSPResult   r         = g.greedyTSP(src, stops);
        if (!r.valid) {
            result = "{\"error\":\"TSP failed – check city names\",\"valid\":false}";
        } else {
            result  = "{";
            result += "\"optimizedRoute\":"  + jsonArray(r.optimizedRoute) + ",";
            result += "\"totalDistance\":"   + std::to_string(r.totalDistance) + ",";
            result += "\"totalFuelCost\":"   + std::to_string(r.totalFuelCost) + ",";
            result += "\"valid\":true";
            result += "}";
        }

    } else if (command == "bfsCheck") {
        std::string src = extractStr(json, "source");
        std::string dst = extractStr(json, "destination");
        bool connected  = g.bfsConnected(src, dst);
        result = std::string("{\"connected\":") + (connected ? "true" : "false") + "}";

    } else if (command == "bfsTraversal") {
        std::string src = extractStr(json, "source");
        auto order      = g.bfsTraversal(src);
        result = "{\"traversal\":" + jsonArray(order) + "}";

    } else if (command == "dfsTraversal") {
        std::string src = extractStr(json, "source");
        auto order      = g.dfsTraversal(src);
        result = "{\"traversal\":" + jsonArray(order) + "}";

    } else if (command == "assignDriver") {
        result = assignDrivers(json);

    } else {
        result = "{\"error\":\"Unknown command: " + command + "\"}";
    }

    std::cout << result << std::endl;
    return 0;
}
