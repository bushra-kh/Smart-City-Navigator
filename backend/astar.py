import heapq
import math


MAX_SPEED_MS = 120 / 3.6  # 120 km/h in m/s — upper bound for heuristic


def haversine(lat1, lon1, lat2, lon2):
    R = 6_371_000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def _edge_travel_time(G, u, v):
    """Minimum travel_time across all parallel edges between u and v."""
    edge_data = G[u][v]
    best = float("inf")
    for k, data in edge_data.items():
        tt = data.get("travel_time", None)
        if tt is None:
            length = data.get("length", 100)
            speed = data.get("speed_kph", 50)
            if isinstance(speed, list):
                speed = speed[0]
            tt = length / (float(speed) / 3.6)
        best = min(best, tt)
    return best


def astar_path(G, origin, dest):
    if origin not in G or dest not in G:
        return {"coords": [], "travel_time": 0, "nodes_expanded": 0, "nodes": []}

    dest_lat = G.nodes[dest]["y"]
    dest_lon = G.nodes[dest]["x"]

    def h(node):
        d = haversine(G.nodes[node]["y"], G.nodes[node]["x"], dest_lat, dest_lon)
        return d / MAX_SPEED_MS

    # (f, g, node, path)
    open_set = [(h(origin), 0.0, origin, [origin])]
    visited = {}
    nodes_expanded = 0

    while open_set:
        f, g, current, path = heapq.heappop(open_set)
        if current in visited:
            continue
        visited[current] = g
        nodes_expanded += 1

        if current == dest:
            coords = [[G.nodes[n]["y"], G.nodes[n]["x"]] for n in path]
            return {
                "coords": coords,
                "travel_time": round(g, 2),
                "nodes_expanded": nodes_expanded,
                "nodes": [str(n) for n in path],
            }

        for nb in G.neighbors(current):
            if nb in visited:
                continue
            tt = _edge_travel_time(G, current, nb)
            new_g = g + tt
            heapq.heappush(open_set, (new_g + h(nb), new_g, nb, path + [nb]))

    return {"coords": [], "travel_time": 0, "nodes_expanded": nodes_expanded, "nodes": []}

