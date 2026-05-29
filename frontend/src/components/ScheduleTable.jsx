export default function ScheduleTable({ signals }) {
  if (!signals || signals.length === 0) {
    return (
      <div className="card">
        <div className="card-title">
          <span className="card-title-icon">🚦</span>
          Signal Schedule — CSP
        </div>
        <div className="empty-state">
          Run A* and click "Schedule Signals" to see the green-light corridor
        </div>
      </div>
    );
  }

  const greenCount = signals.filter(s => s.state === 'GREEN').length;
  const redCount   = signals.length - greenCount;

  return (
    <div className="card">
      <div className="card-title">
        <span className="card-title-icon">🚦</span>
        Signal Schedule — CSP
      </div>

      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.4 }}>
        <strong>How it works:</strong> The Constraint Satisfaction Problem (CSP) calculates a "Green Corridor". It ensures traffic lights turn GREEN exactly when the emergency vehicle arrives, while enforcing a 15-second safety gap to prevent cross-traffic collisions.
      </div>

      {/* Summary */}
      <div className="stats-row" style={{ marginBottom: 12 }}>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--green)' }}>{greenCount}</div>
          <div className="stat-label">GREEN signals</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--red)' }}>{redCount}</div>
          <div className="stat-label">RED signals</div>
        </div>
      </div>

      {/* Table */}
      <div style={{ maxHeight: 260, overflowY: 'auto' }}>
        <table className="sched-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Node</th>
              <th>Arrival</th>
              <th>State</th>
            </tr>
          </thead>
          <tbody>
            {signals.map((s, i) => (
              <tr key={i}>
                <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 10 }}>
                  …{String(s.intersection_id).slice(-6)}
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {s.arrival_time}s
                </td>
                <td>
                  <span className={`signal-badge ${s.state === 'GREEN' ? 'signal-green' : 'signal-red'}`}>
                    <span>{s.state === 'GREEN' ? '🟢' : '🔴'}</span>
                    {s.state}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divider" style={{ marginTop: 10 }} />
      <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
        MRV assigned most-constrained intersections first · Backtracking with forward checking
      </div>
    </div>
  );
}
