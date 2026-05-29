import random

from flask import Flask, request, jsonify
from flask_cors import CORS

from graph_loader import load_graph, get_node_list, update_edge_congestion
from astar import astar_path
from csp_scheduler import schedule_signals
from genetic_optimizer import optimize_fleet
from models import db, Vehicle, Incident, SignalSchedule

app = Flask(__name__)
app.config["SECRET_KEY"] = "smartcity-secret-key"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///smartcity.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

CORS(app, resources={r"/api/*": {"origins": "*"}})

db.init_app(app)

G = None  # Global graph — loaded once at startup
_node_cache = []  # Cached node list for /api/graph/nodes


# ── Startup ────────────────────────────────────────────────────────────────────

def seed_vehicles():
    if Vehicle.query.count() > 0:
        return
    nodes = list(G.nodes())
    step = max(1, len(nodes) // 6)
    seeds = [
        ("Ambulance Alpha",   "ambulance",     nodes[step * 0]),
        ("Ambulance Beta",    "ambulance",     nodes[step * 1]),
        ("Fire Truck 1",      "fire_truck",    nodes[step * 2]),
        ("Fire Truck 2",      "fire_truck",    nodes[step * 3]),
        ("Patrol Car 1",      "patrol_car",    nodes[step * 4]),
        ("Delivery Van 1",    "delivery_van",  nodes[step * 5]),
    ]
    for name, vtype, nid in seeds:
        d = G.nodes[nid]
        db.session.add(Vehicle(name=name, vehicle_type=vtype,
                                node_id=str(nid), lat=d["y"], lon=d["x"]))
    db.session.commit()
    print("[Seed] Vehicles seeded.")





# ── API Endpoints ──────────────────────────────────────────────────────────────

@app.route("/api/graph/nodes", methods=["GET"])
def get_nodes():
    return jsonify(_node_cache)


@app.route("/api/path", methods=["POST"])
def find_path():
    data = request.get_json()
    try:
        origin = int(data["origin_node"])
        dest = int(data["dest_node"])
    except (KeyError, ValueError):
        return jsonify({"error": "origin_node and dest_node are required integers"}), 400

    vehicle_type = data.get("vehicle_type", "ambulance")
    astar = astar_path(G, origin, dest)
    return jsonify({
        "path_coords": astar["coords"],
        "travel_time_seconds": astar["travel_time"],
        "nodes_expanded": astar["nodes_expanded"],
        "path_nodes": astar["nodes"],
        "vehicle_type": vehicle_type,
    })


@app.route("/api/schedule", methods=["POST"])
def schedule():
    data = request.get_json()
    route_nodes = [int(n) for n in data.get("route_node_ids", [])]
    priority = int(data.get("priority", 1))
    result = schedule_signals(G, route_nodes, priority)
    return jsonify(result)


@app.route("/api/optimize", methods=["POST"])
def optimize():
    data = request.get_json()
    vehicles = data.get("vehicles", [])
    incidents = data.get("incidents", [])
    result = optimize_fleet(G, vehicles, incidents)
    return jsonify(result)


@app.route("/api/vehicles", methods=["GET"])
def get_vehicles():
    return jsonify([v.to_dict() for v in Vehicle.query.all()])


@app.route("/api/vehicles", methods=["POST"])
def add_vehicle():
    d = request.get_json()
    v = Vehicle(name=d["name"], vehicle_type=d["type"],
                node_id=str(d["node_id"]), lat=d["lat"], lon=d["lon"])
    db.session.add(v)
    db.session.commit()
    return jsonify(v.to_dict()), 201


@app.route("/api/incidents", methods=["GET"])
def get_incidents():
    return jsonify([i.to_dict() for i in Incident.query.filter_by(resolved=False).all()])


@app.route("/api/incidents", methods=["POST"])
def add_incident():
    d = request.get_json()
    inc = Incident(node_id=str(d["node_id"]), lat=d["lat"], lon=d["lon"],
                   priority=d.get("priority", 1), description=d.get("description", "Incident"))
    db.session.add(inc)
    db.session.commit()
    return jsonify(inc.to_dict()), 201


@app.route("/api/incidents/<int:inc_id>/resolve", methods=["POST"])
def resolve_incident(inc_id):
    inc = Incident.query.get_or_404(inc_id)
    inc.resolved = True
    db.session.commit()
    return jsonify({"status": "resolved"})


@app.route("/api/traffic/update", methods=["POST"])
def traffic_update():
    d = request.get_json()
    u, v, k = int(d["u"]), int(d["v"]), int(d.get("k", 0))
    factor = float(d["congestion_factor"])
    update_edge_congestion(G, u, v, k, factor)
    return jsonify({"status": "ok"})


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "nodes": len(G.nodes()), "edges": len(G.edges())})


# ── Main ───────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        G = load_graph()
        _node_cache = get_node_list(G)
        seed_vehicles()

    print("[Server] Starting Smart City API on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=False)
