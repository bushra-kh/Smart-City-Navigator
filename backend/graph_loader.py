import osmnx as ox
import pickle
import os
import math

CITY_NAME = "Islamabad, Pakistan"
GRAPH_CACHE = os.path.join(os.path.dirname(__file__), "city_graph.pkl")


def load_graph():
    if os.path.exists(GRAPH_CACHE):
        print(f"[GraphLoader] Loading cached graph...")
        with open(GRAPH_CACHE, "rb") as f:
            G = pickle.load(f)
        print(f"[GraphLoader] Loaded: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges")
    else:
        print(f"[GraphLoader] Downloading graph for {CITY_NAME} (this may take 1-2 min)...")
        G = ox.graph_from_place(CITY_NAME, network_type="drive")
        G = ox.add_edge_speeds(G)
        G = ox.add_edge_travel_times(G)
        # Add congestion_factor=1.0 (free flow) to all edges
        for u, v, k, data in G.edges(keys=True, data=True):
            data["congestion_factor"] = 1.0
        with open(GRAPH_CACHE, "wb") as f:
            pickle.dump(G, f)
        print(f"[GraphLoader] Downloaded and cached: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges")
    return G


def get_node_list(G):
    """Return list of all nodes with lat/lon for the frontend."""
    return [
        {"id": nid, "lat": data["y"], "lon": data["x"]}
        for nid, data in G.nodes(data=True)
    ]


def update_edge_congestion(G, u, v, k, factor):
    """Update congestion factor and recompute travel_time for an edge."""
    factor = max(0.1, min(1.0, factor))
    if G.has_edge(u, v, k):
        data = G[u][v][k]
        data["congestion_factor"] = factor
        length = data.get("length", 100)
        speed = data.get("speed_kph", 50)
        if isinstance(speed, list):
            speed = speed[0]
        speed_ms = (float(speed) * factor) / 3.6
        data["travel_time"] = length / speed_ms if speed_ms > 0 else 9999
