import {
  Chart as ChartJS,
  CategoryScale, LinearScale,
  BarElement, LineElement, PointElement,
  Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: '#8b9bbf', font: { size: 10, family: 'Inter' }, boxWidth: 12 },
    },
    tooltip: {
      backgroundColor: '#0d1628',
      borderColor: 'rgba(0,212,255,0.3)',
      borderWidth: 1,
      titleColor: '#f0f4ff',
      bodyColor: '#8b9bbf',
    },
  },
  scales: {
    x: {
      ticks: { color: '#4a5878', font: { size: 10 } },
      grid: { color: 'rgba(255,255,255,0.04)' },
    },
    y: {
      ticks: { color: '#4a5878', font: { size: 10 } },
      grid: { color: 'rgba(255,255,255,0.04)' },
    },
  },
};

export default function MetricsChart({ routeMetrics, gaMetrics }) {
  const hasRoute = routeMetrics && routeMetrics.nodes_expanded;
  const hasGA    = gaMetrics && gaMetrics.total_time;

  return (
    <div className="card">
      <div className="card-title">
        <span className="card-title-icon">📊</span>
        Benchmark Metrics
      </div>

      {!hasRoute && !hasGA && (
        <div className="empty-state">Run A* or GA to see benchmark comparisons</div>
      )}

      {/* A* Metrics */}
      {hasRoute && (
        <div style={{ marginBottom: 14 }}>
          <div className="form-label" style={{ marginBottom: 8 }}>
            A* Pathfinding Metrics
          </div>
          <div className="metric-row">
            <span className="metric-key">Nodes expanded</span>
            <span className="metric-val">{routeMetrics.nodes_expanded} nodes</span>
          </div>
          <div className="metric-row">
            <span className="metric-key">Travel time</span>
            <span className="metric-val">{Math.round(routeMetrics.travel_time_seconds)}s</span>
          </div>
        </div>
      )}

      {/* GA vs Greedy */}
      {hasGA && (
        <>
          {hasRoute && <div className="divider" style={{ margin: '8px 0' }} />}
          <div>
            <div className="form-label" style={{ marginBottom: 8 }}>
              Total Response Time — GA vs Greedy
            </div>
            <div style={{ height: 110 }}>
              <Bar
                options={chartOptions}
                data={{
                  labels: ['Genetic Algorithm', 'Greedy'],
                  datasets: [{
                    label: 'Total Time (s)',
                    data: [gaMetrics.total_time, gaMetrics.greedy_time],
                    backgroundColor: ['rgba(0,255,136,0.6)', 'rgba(255,77,109,0.6)'],
                    borderColor:     ['#00ff88', '#ff4d6d'],
                    borderWidth: 1,
                    borderRadius: 4,
                  }],
                }}
              />
            </div>
            <div className="metric-row" style={{ marginTop: 6 }}>
              <span className="metric-key">GA improvement</span>
              <span className={`metric-val ${gaMetrics.improvement_pct > 0 ? 'metric-good' : 'metric-bad'}`}>
                {gaMetrics.improvement_pct}% faster
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
