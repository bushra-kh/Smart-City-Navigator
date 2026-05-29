import { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000';

const VEHICLE_TYPES = ['ambulance', 'fire_truck', 'patrol_car', 'delivery_van'];
const VEHICLE_ICONS = { ambulance: '🚑', fire_truck: '🚒', patrol_car: '🚓', delivery_van: '🚐' };

export default function FleetPanel({ vehicles, incidents, nodes, onPickNode, onOptimized, onIncidentAdded }) {
  const [loading, setLoading]       = useState(false);
  const [result, setResult]         = useState(null);
  const [incNode, setIncNode]       = useState(null);
  const [incPriority, setIncPriority] = useState(1);
  const [incDesc, setIncDesc]       = useState('');
  const [addingInc, setAddingInc]   = useState(false);

  const pickIncidentNode = () => onPickNode('incident', (node) => setIncNode(node));

  const addIncident = async () => {
    if (!incNode) return;
    setAddingInc(true);
    try {
      const res = await axios.post(`${API}/api/incidents`, {
        node_id: incNode.id,
        lat: incNode.lat,
        lon: incNode.lon,
        priority: incPriority,
        description: incDesc || 'Incident reported',
      });
      onIncidentAdded(res.data);
      setIncNode(null);
      setIncDesc('');
    } catch (e) {
      console.error(e);
    } finally {
      setAddingInc(false);
    }
  };

  const optimize = async () => {
    if (!vehicles.length || !incidents.length) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/optimize`, {
        vehicles: vehicles.map(v => ({ id: v.id, node_id: v.node_id, lat: v.lat, lon: v.lon, name: v.name, type: v.type })),
        incidents: incidents.map(i => ({ id: i.id, node_id: i.node_id, lat: i.lat, lon: i.lon, priority: i.priority })),
      });
      setResult(res.data);
      onOptimized(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fmtTime = s => s ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : '—';

  return (
    <div className="card">
      <div className="card-title">
        <span className="card-title-icon">🚨</span>
        Fleet Optimizer — GA
      </div>

      {/* Fleet list */}
      <div style={{ marginBottom: 10 }}>
        <div className="form-label" style={{ marginBottom: 6 }}>Active Fleet ({vehicles.length})</div>
        {vehicles.length === 0 && <div className="empty-state">No vehicles loaded</div>}
        {vehicles.slice(0, 4).map(v => (
          <div key={v.id} className="assign-row">
            <div className="vehicle-icon">{VEHICLE_ICONS[v.type] || '🚗'}</div>
            <div className="assign-info">
              <div className="assign-name">{v.name}</div>
              <div className="assign-detail">{v.status}</div>
            </div>
            <span style={{
              fontSize: 9, padding: '2px 6px', borderRadius: 99,
              background: v.status === 'available' ? 'var(--green-dim)' : 'var(--red-dim)',
              color: v.status === 'available' ? 'var(--green)' : 'var(--red)',
            }}>
              {v.status}
            </span>
          </div>
        ))}
        {vehicles.length > 4 && (
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
            +{vehicles.length - 4} more vehicles
          </div>
        )}
      </div>

      <div className="divider" />

      {/* Add incident */}
      <div style={{ margin: '10px 0' }}>
        <div className="form-label" style={{ marginBottom: 6 }}>Report Incident</div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <div className="form-input" style={{ flex: 1, color: incNode ? 'var(--amber)' : 'var(--text-muted)', cursor: 'default', fontSize: 11 }}>
            {incNode ? `Node …${String(incNode.id).slice(-6)}` : 'Click map to pick'}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={pickIncidentNode}>Pick</button>
        </div>

        <div className="form-group">
          <select className="form-select" value={incPriority} onChange={e => setIncPriority(Number(e.target.value))}>
            <option value={1}>Priority 1 — Critical</option>
            <option value={2}>Priority 2 — Urgent</option>
            <option value={3}>Priority 3 — Normal</option>
          </select>
        </div>

        <div className="form-group">
          <input
            className="form-input"
            placeholder="Description (optional)"
            value={incDesc}
            onChange={e => setIncDesc(e.target.value)}
          />
        </div>

        <button className="btn btn-danger btn-sm" style={{ width: '100%' }} onClick={addIncident} disabled={!incNode || addingInc}>
          {addingInc ? <span className="spinner" /> : '+'} Add Incident
        </button>
      </div>

      {/* Active incidents */}
      {incidents.length > 0 && (
        <>
          <div className="divider" />
          <div style={{ margin: '8px 0' }}>
            <div className="form-label" style={{ marginBottom: 6 }}>Active Incidents ({incidents.length})</div>
            {incidents.map(inc => (
              <div key={inc.id} className="assign-row">
                <span className={`incident-badge p${inc.priority}`}>P{inc.priority}</span>
                <div className="assign-info">
                  <div className="assign-name">{inc.description}</div>
                  <div className="assign-detail">Node …{String(inc.node_id).slice(-6)}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="divider" style={{ margin: '10px 0' }} />

      <button className="btn btn-primary" onClick={optimize} disabled={loading || !vehicles.length || !incidents.length}>
        {loading ? <span className="spinner" /> : '🧬'} Optimize Fleet (GA)
      </button>

      {/* GA results */}
      {result && (
        <>
          <div className="divider" style={{ margin: '12px 0' }} />
          
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.4 }}>
            <strong>How it works:</strong> The Genetic Algorithm (GA) evaluates hundreds of random dispatch combinations, mathematically "breeding" the best ones. It finds the absolute optimal way to assign vehicles to incidents to minimize total city-wide response time, outperforming a standard nearest-vehicle (Greedy) approach.
          </div>

          <div className="stats-row">
            <div className="stat-tile">
              <div className="stat-value">{fmtTime(result.total_time)}</div>
              <div className="stat-label">GA Total Time</div>
            </div>
            <div className="stat-tile">
              <div className="stat-value" style={{ color: result.improvement_pct > 0 ? 'var(--green)' : 'var(--red)' }}>
                {result.improvement_pct}%
              </div>
              <div className="stat-label">vs Greedy</div>
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <div className="form-label" style={{ marginBottom: 6 }}>Assignments</div>
            {result.assignments?.map((a, i) => (
              <div key={i} className="assign-row">
                <div className="vehicle-icon">{VEHICLE_ICONS[a.vehicle_type] || '🚗'}</div>
                <div className="assign-info">
                  <div className="assign-name">{a.vehicle_name}</div>
                  <div className="assign-detail">→ Incident #{a.incident_id} · {fmtTime(a.travel_time)}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
