import random
import math
from deap import base, creator, tools, algorithms


def _haversine_seconds(lat1, lon1, lat2, lon2, speed_kmh=50):
    R = 6_371_000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi, dlambda = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    dist = 2 * R * math.asin(math.sqrt(a))
    return dist / (speed_kmh / 3.6)


def _build_tt_matrix(G, vehicles, incidents):
    matrix = []
    for v in vehicles:
        row = []
        for inc in incidents:
            try:
                vn = G.nodes[int(v["node_id"])]
                ni = G.nodes[int(inc["node_id"])]
                tt = _haversine_seconds(vn["y"], vn["x"], ni["y"], ni["x"])
            except Exception:
                tt = random.uniform(200, 1200)
            row.append(tt)
        matrix.append(row)
    return matrix


def _greedy(vehicles, incidents, tt_matrix):
    total = 0.0
    for inc_idx in range(len(incidents)):
        best = min(range(len(vehicles)), key=lambda vi: tt_matrix[vi][inc_idx])
        total += tt_matrix[best][inc_idx]
    return total


def optimize_fleet(G, vehicles, incidents):
    if not vehicles or not incidents:
        return {"assignments": [], "total_time": 0, "greedy_time": 0, "improvement_pct": 0}

    n_v = len(vehicles)
    n_i = len(incidents)
    tt_matrix = _build_tt_matrix(G, vehicles, incidents)

    # --- Clean up DEAP global creator to avoid re-registration errors ---
    for attr in ("FitnessGA", "IndividualGA"):
        if hasattr(creator, attr):
            delattr(creator, attr)

    creator.create("FitnessGA", base.Fitness, weights=(-1.0,))
    creator.create("IndividualGA", list, fitness=creator.FitnessGA)

    toolbox = base.Toolbox()
    toolbox.register("attr_v", random.randint, 0, n_v - 1)
    toolbox.register("individual", tools.initRepeat, creator.IndividualGA, toolbox.attr_v, n=n_i)
    toolbox.register("population", tools.initRepeat, list, toolbox.individual)

    def evaluate(ind):
        total = 0.0
        max_tt = 0.0
        for inc_idx, v_idx in enumerate(ind):
            tt = tt_matrix[v_idx][inc_idx]
            pri = incidents[inc_idx].get("priority", 1)
            total += tt / max(pri, 1)
            max_tt = max(max_tt, tt)
        return (total + 0.5 * max_tt,)

    toolbox.register("evaluate", evaluate)
    toolbox.register("mate", tools.cxUniform, indpb=0.5)
    toolbox.register("mutate", tools.mutUniformInt, low=0, up=max(n_v - 1, 0), indpb=0.2)
    toolbox.register("select", tools.selTournament, tournsize=5)

    pop = toolbox.population(n=200)
    hof = tools.HallOfFame(5)
    algorithms.eaSimple(pop, toolbox, cxpb=0.7, mutpb=0.05, ngen=150, halloffame=hof, verbose=False)

    best = hof[0]
    assignments = []
    total_time = 0.0
    for inc_idx, v_idx in enumerate(best):
        tt = tt_matrix[v_idx][inc_idx]
        total_time += tt
        assignments.append({
            "incident_id": incidents[inc_idx]["id"],
            "incident_node": incidents[inc_idx]["node_id"],
            "vehicle_id": vehicles[v_idx]["id"],
            "vehicle_name": vehicles[v_idx].get("name", f"Vehicle {v_idx + 1}"),
            "vehicle_type": vehicles[v_idx].get("type", "unknown"),
            "travel_time": round(tt, 1),
        })

    greedy_time = _greedy(vehicles, incidents, tt_matrix)
    improvement = round((1 - total_time / max(greedy_time, 1)) * 100, 1)

    return {
        "assignments": assignments,
        "total_time": round(total_time, 1),
        "greedy_time": round(greedy_time, 1),
        "improvement_pct": improvement,
    }
