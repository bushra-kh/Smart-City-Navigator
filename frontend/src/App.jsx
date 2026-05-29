import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import MapView from './components/MapView';
import RoutePlanner from './components/RoutePlanner';
import FleetPanel from './components/FleetPanel';
import ScheduleTable from './components/ScheduleTable';
import MetricsChart from './components/MetricsChart';
import './index.css';

const API = 'http://localhost:5000';

// ── Toast helper ─────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const add = (msg) => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  };
  return { toasts, add };
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [nodes, setNodes]         = useState([]);
  const [vehicles, setVehicles]   = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [route, setRoute]         = useState([]);
  const [signals, setSignals]     = useState([]);
  const [routeMetrics, setRouteMetrics] = useState(null);
  const [gaMetrics, setGaMetrics]       = useState(null);
  const [backendOk, setBackendOk]       = useState(false);

  // Node picker state
  const [pickMode, setPickMode]   = useState(false);
  const pickCallbackRef           = useRef(null);

  const { toasts, add: addToast } = useToast();

  // ── Load initial data ──
  useEffect(() => {
    const init = async () => {
      try {
        await axios.get(`${API}/api/health`);
        setBackendOk(true);
        addToast('✅ Connected to Smart City backend');

        const [nodesRes, vehiclesRes, incidentsRes] = await Promise.all([
          axios.get(`${API}/api/graph/nodes`),
          axios.get(`${API}/api/vehicles`),
          axios.get(`${API}/api/incidents`),
        ]);
        setNodes(nodesRes.data);
        setVehicles(vehiclesRes.data);
        setIncidents(incidentsRes.data);
        addToast(`🗺️ Loaded ${nodesRes.data.length.toLocaleString()} Islamabad nodes`);
      } catch {
        addToast('⚠️ Backend offline — start Flask server first');
      }
    };
    init();
  }, []);


  // ── Node pick callback ──
  const onPickNode = useCallback((target, cb) => {
    pickCallbackRef.current = cb;
    setPickMode(true);
    addToast(`🖱️ Click on the map to pick ${target} node`);
  }, []);

  const handleNodePick = useCallback((node) => {
    if (pickCallbackRef.current) {
      pickCallbackRef.current(node);
      pickCallbackRef.current = null;
    }
    setPickMode(false);
  }, []);

  // ── Route found callback ──
  const handleRouteFound = (coords, pathNodes, metrics) => {
    setRoute(coords);
    setSignals([]);
    setRouteMetrics(metrics);
    addToast(`⚡ A* found route: ${pathNodes.length} intersections, ${Math.round(metrics.travel_time_seconds)}s`);
  };

  // ── Signals scheduled callback ──
  const handleSignalsScheduled = (schedule) => {
    setSignals(schedule);
    addToast(`🚦 CSP scheduled ${schedule.length} signal states`);
  };

  // ── GA optimized callback ──
  const handleOptimized = (result) => {
    setGaMetrics(result);
    addToast(`🧬 GA optimized ${result.assignments?.length} assignments (${result.improvement_pct}% better than greedy)`);
  };

  // ── Incident added callback ──
  const handleIncidentAdded = (inc) => {
    setIncidents(prev => [...prev, inc]);
    addToast(`🚨 Incident #${inc.id} added (Priority ${inc.priority})`);
  };

  return (
    <div className="app-shell">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-logo">
          <svg viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="13" stroke="#00d4ff" strokeWidth="1.5" />
            <path d="M8 14h3l2-5 3 10 2-7 2 2h0" stroke="#00d4ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Smart City Navigation &amp; Traffic Optimizer
        </div>

        <div className="header-status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="status-dot" style={{ background: backendOk ? 'var(--green)' : 'var(--red)', boxShadow: `0 0 8px ${backendOk ? 'var(--green)' : 'var(--red)'}` }} />
            {backendOk ? 'Backend Online' : 'Backend Offline'}
          </div>
          <span className="header-tag">Islamabad, PK</span>
          <span className="header-tag">{nodes.length.toLocaleString()} Nodes</span>
        </div>
      </header>

      {/* ── Left sidebar ── */}
      <aside className="sidebar">
        <RoutePlanner
          nodes={nodes}
          onRouteFound={handleRouteFound}
          onSignalsScheduled={handleSignalsScheduled}
          onPickNode={onPickNode}
          pickTarget={pickMode}
        />
        <FleetPanel
          vehicles={vehicles}
          incidents={incidents}
          nodes={nodes}
          onPickNode={onPickNode}
          onOptimized={handleOptimized}
          onIncidentAdded={handleIncidentAdded}
        />
      </aside>

      {/* ── Map ── */}
      <main className="map-wrap">
        <MapView
          nodes={nodes}
          route={route}
          signals={signals}
          vehicles={vehicles}
          incidents={incidents}
          pickMode={pickMode}
          onNodePick={handleNodePick}
        />
      </main>

      {/* ── Right sidebar ── */}
      <aside className="sidebar sidebar-right">
        <ScheduleTable signals={signals} />
        <MetricsChart routeMetrics={routeMetrics} gaMetrics={gaMetrics} />
      </aside>

      {/* ── Toasts ── */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast">{t.msg}</div>
        ))}
      </div>
    </div>
  );
}
