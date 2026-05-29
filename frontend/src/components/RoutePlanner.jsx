import { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000';

const VEHICLE_TYPES = ['ambulance', 'fire_truck', 'patrol_car', 'delivery_van'];
const VEHICLE_LABELS = { ambulance: '🚑 Ambulance', fire_truck: '🚒 Fire Truck', patrol_car: '🚓 Patrol Car', delivery_van: '🚐 Delivery Van' };

export default function RoutePlanner({ nodes, onRouteFound, onSignalsScheduled, onPickNode, pickTarget }) {
  const [originNode, setOriginNode]     = useState(null);
  const [destNode, setDestNode]         = useState(null);
  const [vehicleType, setVehicleType]   = useState('ambulance');
  const [priority, setPriority]         = useState(1);
  const [loading, setLoading]           = useState(false);
  const [metrics, setMetrics]           = useState(null);

  // When parent signals a pick event
  const handlePickOrigin = () => onPickNode('origin', (node) => setOriginNode(node));
  const handlePickDest   = () => onPickNode('dest',   (node) => setDestNode(node));

  const findRoute = async () => {
    if (!originNode || !destNode) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/path`, {
        origin_node: originNode.id,
        dest_node: destNode.id,
        vehicle_type: vehicleType,
      });
      const d = res.data;
      setMetrics(d);
      onRouteFound(d.path_coords, d.path_nodes, d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const scheduleSignals = async () => {
    if (!metrics?.path_nodes?.length) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/schedule`, {
        route_node_ids: metrics.path_nodes,
        priority,
      });
      onSignalsScheduled(res.data.schedule || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fmtTime = (s) => s ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : '—';

  return (
    <div className="card">
      <div className="card-title">
        <span className="card-title-icon">🗺</span>
        Route Planner — A*
      </div>

      {/* Vehicle type */}
      <div className="form-group">
        <label className="form-label">Vehicle Type</label>
        <select className="form-select" value={vehicleType} onChange={e => setVehicleType(e.target.value)}>
          {VEHICLE_TYPES.map(t => <option key={t} value={t}>{VEHICLE_LABELS[t]}</option>)}
        </select>
      </div>

      {/* Priority */}
      <div className="form-group">
        <label className="form-label">Priority Level</label>
        <select className="form-select" value={priority} onChange={e => setPriority(Number(e.target.value))}>
          <option value={1}>1 — Standard</option>
          <option value={2}>2 — Urgent</option>
          <option value={3}>3 — Emergency</option>
        </select>
      </div>

      {/* Origin */}
      <div className="form-group">
        <label className="form-label">Origin Node</label>
        <div style={{ display: 'flex', gap: 6 }}>
          <div className="form-input" style={{ flex: 1, color: originNode ? 'var(--cyan)' : 'var(--text-muted)', cursor: 'default' }}>
            {originNode ? `Node …${String(originNode.id).slice(-6)}` : 'Click map to pick'}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handlePickOrigin}>Pick</button>
        </div>
      </div>

      {/* Destination */}
      <div className="form-group">
        <label className="form-label">Destination Node</label>
        <div style={{ display: 'flex', gap: 6 }}>
          <div className="form-input" style={{ flex: 1, color: destNode ? 'var(--green)' : 'var(--text-muted)', cursor: 'default' }}>
            {destNode ? `Node …${String(destNode.id).slice(-6)}` : 'Click map to pick'}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handlePickDest}>Pick</button>
        </div>
      </div>

      <button className="btn btn-primary" onClick={findRoute} disabled={!originNode || !destNode || loading}>
        {loading ? <span className="spinner" /> : '⚡'} Find Route (A*)
      </button>

      {/* Metrics after route found */}
      {metrics && (
        <>
          <div className="divider" style={{ margin: '12px 0' }} />
          <div className="stats-row">
            <div className="stat-tile">
              <div className="stat-value">{fmtTime(metrics.travel_time_seconds)}</div>
              <div className="stat-label">A* Travel Time</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value" style={{ color: 'var(--cyan)' }}>
                {metrics.path_nodes?.length}
              </div>
              <div className="stat-label">Intersections</div>
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div className="metric-row">
              <span className="metric-key">A* nodes expanded</span>
              <span className="metric-val">{metrics.nodes_expanded?.toLocaleString()}</span>
            </div>
          </div>

          <div className="divider" style={{ margin: '12px 0' }} />
          <button className="btn btn-success" onClick={scheduleSignals} disabled={loading}>
            {loading ? <span className="spinner" /> : '🚦'} Schedule Signals (CSP)
          </button>
        </>
      )}
    </div>
  );
}
