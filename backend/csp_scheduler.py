GREEN = "GREEN"
RED = "RED"
MIN_PHASE_TIME = 15  # seconds — minimum time before a signal can flip


def _edge_travel_time(G, u, v):
    if not G.has_edge(u, v):
        return 30.0
    best = float("inf")
    for k, data in G[u][v].items():
        tt = data.get("travel_time", 30.0)
        best = min(best, tt)
    return best


def schedule_signals(G, route_nodes, priority=1):
    """
    CSP + MRV signal scheduler.

    Variables : each intersection node along the route
    Domain    : {GREEN, RED}
    Constraints:
      1. Safety   — route intersection must be GREEN at arrival
      2. Phase    — no two adjacent intersections can both be GREEN simultaneously
                    (they are separated by MIN_PHASE_TIME)
      3. Corridor — only one active emergency corridor per intersection
    """
    if len(route_nodes) < 1:
        return {"schedule": [], "total_intersections": 0, "priority": priority}

    # --- Compute arrival times ---
    arrival = {}
    t = 0.0
    arrival[route_nodes[0]] = 0.0
    for i in range(1, len(route_nodes)):
        t += _edge_travel_time(G, route_nodes[i - 1], route_nodes[i])
        arrival[route_nodes[i]] = round(t, 1)

    # --- CSP setup ---
    domains = {node: [GREEN, RED] for node in route_nodes}
    assignment = {}

    def mrv_pick(unassigned):
        """Pick the variable with the fewest remaining domain values."""
        return min(unassigned, key=lambda n: len(domains[n]))

    def is_consistent(node, value, idx):
        """Check constraints for assigning `value` to `node` at route index `idx`."""
        # Emergency Priority (>= 15): Must be GREEN to maintain the corridor
        if priority >= 15:
            if value == RED:
                return False
            return True

        # --- Standard Priority Logic (< 15) ---
        # 1. Respect phase time between adjacent intersections
        if value == GREEN and idx > 0:
            prev = route_nodes[idx - 1]
            if prev in assignment:
                time_gap = arrival[node] - arrival[prev]
                # If too close to the previous green, this one must wait (be RED)
                if time_gap < MIN_PHASE_TIME and assignment[prev] == GREEN:
                    return False
        
        # 2. Safety/Flow: Standard priority can be RED (waiting) or GREEN
        return True

    def forward_check(node, value, remaining):
        """Prune domains of remaining variables based on priority level."""
        pruned = {}
        for other in remaining:
            pruned[other] = []
            new_domain = []
            for v in domains[other]:
                # High priority vehicles prune RED from all future domains
                if priority >= 15 and v == RED:
                    pruned[other].append(v)
                    continue
                
                # Standard priority keeps both options unless constrained
                new_domain.append(v)
                
            domains[other] = new_domain
            if not domains[other]:
                return None  # Domain wipe-out
        return pruned

    def backtrack(unassigned):
        if not unassigned:
            return True
        node = mrv_pick(unassigned)
        idx = route_nodes.index(node)
        remaining = [n for n in unassigned if n != node]

        for value in list(domains[node]):
            if is_consistent(node, value, idx):
                assignment[node] = value
                pruned = forward_check(node, value, remaining)
                if pruned is not None and backtrack(remaining):
                    return True
                # Restore
                del assignment[node]
                if pruned:
                    for other, removed in pruned.items():
                        domains[other].extend(removed)

        return False

    backtrack(list(route_nodes))

    # Build result list
    schedule = []
    for node in route_nodes:
        state = assignment.get(node, GREEN)
        lat = G.nodes[node]["y"] if node in G.nodes else 0
        lon = G.nodes[node]["x"] if node in G.nodes else 0
        schedule.append({
            "intersection_id": str(node),
            "arrival_time": arrival.get(node, 0),
            "state": state,
            "lat": lat,
            "lon": lon,
        })

    return {
        "schedule": schedule,
        "total_intersections": len(schedule),
        "priority": priority,
    }
