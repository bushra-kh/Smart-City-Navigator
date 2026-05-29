# Smart City Navigation & Traffic Optimizer

## 1. Project Overview
This project builds a real-world intelligent traffic management system for ground vehicles (emergency vehicles, delivery vans, patrol cars) operating within a city road network. It combines three classical AI algorithms — A* Search, CSP + MRV, and Genetic Algorithm — into a unified system that solves distinct but interconnected problems.

The system uses real city road data from OpenStreetMap (via OSMnx) rather than a synthetic grid, making the results applicable to actual urban environments. Each algorithm addresses a specific, real problem that smart city infrastructure must solve today.

## 2. The Three Real Problems We Are Solving

### Problem 1 — Finding the Fastest Route Under Traffic (A*)
When an emergency vehicle receives a call, it must find the fastest path through the city. The naive answer is shortest distance, but that is wrong in practice. The system computes travel time, not distance, dynamically adjusting as traffic conditions shift. We use **A* Search** with a haversine distance heuristic.

### Problem 2 — Coordinating Traffic Signals (CSP + MRV)
Once a route is known for an emergency vehicle, the city must create a green-light corridor without causing gridlock. We model this as a **Constraint Satisfaction Problem (CSP)** using the **Most Restricted Variable (MRV)** heuristic to assign signal states (GREEN/RED) while respecting safety and phase time constraints.

### Problem 3 — Assigning the Right Vehicle to Each Call (Genetic Algorithm)
When several incidents occur at once, a greedy nearest-vehicle approach is suboptimal because it ignores future coverage needs. The **Genetic Algorithm** searches the space of all possible assignments to find the globally optimal fleet dispatch, minimizing response time and coverage gaps.

## 3. Project Objectives
- **Compute the time-optimal path** for any vehicle on a real city road graph.
- **Schedule a green-light corridor** for emergency vehicles across sequential intersections.
- **Optimally assign multiple vehicles** to multiple simultaneous incidents.
- **Visualize all routes, signal states, and vehicle positions** on a live interactive city map.

## 4. Technology Stack
- **Frontend**: React.js, Leaflet.js + react-leaflet, Chart.js, Socket.IO (client)
- **Backend**: Python 3.11 + Flask, Flask-SocketIO
- **Data & Algorithms**: OSMnx, NetworkX, DEAP (Genetic Algorithm), SQLite + SQLAlchemy
- **Deployment**: Render (backend), Vercel (frontend)

## 5. System Architecture
The frontend sends requests to the Flask API. The backend orchestrates A* (routing), CSP (signal scheduling), and GA (fleet assignment). The React frontend visualizes the results on an interactive Leaflet map, and SocketIO pushes real-time vehicle and signal updates.

## 6. API Endpoints
| Method | Endpoint | Description | Algorithm |
|--------|----------|-------------|-----------|
| POST   | `/api/path` | Compute the time-optimal route between nodes | A* |
| POST   | `/api/schedule` | Schedule green-light corridor for a route | CSP + MRV |
| POST   | `/api/optimize` | Optimally assign vehicles to incidents | Genetic Algorithm |
| GET    | `/api/graph/nodes` | Retrieve city graph nodes (intersections) | OSMnx |
| GET    | `/api/vehicles` | Retrieve vehicle status and positions | DB query |
| POST   | `/api/traffic/update`| Update edge weights (traffic congestion) | A* weight update |
| WS     | `/ws/positions` | Live vehicle positions stream | SocketIO |
