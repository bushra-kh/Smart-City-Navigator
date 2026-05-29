import { useRef, useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const VEHICLE_ICONS = {
  ambulance:    '🚑',
  fire_truck:   '🚒',
  patrol_car:   '🚓',
  delivery_van: '🚐',
};

function vehicleIcon(type) {
  const emoji = VEHICLE_ICONS[type] || '🚗';
  return L.divIcon({
    html: `<div style="font-size:20px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.8))">${emoji}</div>`,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// Click handler component
function ClickHandler({ pickMode, onNodePick, nodes }) {
  useMapEvents({
    click(e) {
      if (!pickMode || !nodes.length) return;
      const { lat, lng } = e.latlng;
      // Find nearest node
      let best = null, bestDist = Infinity;
      for (const n of nodes) {
        const d = Math.hypot(n.lat - lat, n.lon - lng);
        if (d < bestDist) { bestDist = d; best = n; }
      }
      if (best) onNodePick(best);
    },
  });
  return null;
}

export default function MapView({ nodes, route, signals, vehicles, incidents, pickMode, onNodePick }) {
  const center = [33.6844, 73.0479]; // Islamabad

  return (
    <div className="map-wrap" style={{ position: 'relative', height: '100%' }}>
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}
        zoomControl={true} attributionControl={false}>

        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution="&copy; CartoDB"
        />

        <ClickHandler pickMode={pickMode} onNodePick={onNodePick} nodes={nodes} />

        {/* Route polyline */}
        {route.length > 1 && (
          <Polyline
            positions={route}
            pathOptions={{ color: '#00d4ff', weight: 4, opacity: 0.9, dashArray: null }}
          />
        )}

        {/* Signal markers along route */}
        {signals.map((s, i) => (
          <CircleMarker
            key={`sig-${i}`}
            center={[s.lat, s.lon]}
            radius={7}
            pathOptions={{
              color: s.state === 'GREEN' ? '#00ff88' : '#ff4d6d',
              fillColor: s.state === 'GREEN' ? '#00ff88' : '#ff4d6d',
              fillOpacity: 0.85,
              weight: 2,
            }}
          >
            <Popup>
              <div style={{ fontSize: 11, color: '#000' }}>
                <b>Intersection {s.intersection_id?.slice(-5)}</b><br />
                State: <b>{s.state}</b><br />
                Arrival: {s.arrival_time}s
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Vehicle markers */}
        {vehicles.map(v => (
          <Marker key={`v-${v.id}`} position={[v.lat, v.lon]} icon={vehicleIcon(v.type)}>
            <Popup>
              <div style={{ fontSize: 11, color: '#000' }}>
                <b>{v.name}</b><br />
                Type: {v.type}<br />
                Status: {v.status}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Incident markers */}
        {incidents.map(inc => (
          <CircleMarker
            key={`inc-${inc.id}`}
            center={[inc.lat, inc.lon]}
            radius={8}
            pathOptions={{ color: '#ffb347', fillColor: '#ffb347', fillOpacity: 0.8, weight: 2 }}
          >
            <Popup>
              <div style={{ fontSize: 11, color: '#000' }}>
                <b>Incident #{inc.id}</b><br />
                Priority: {inc.priority}<br />
                {inc.description}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {pickMode && (
        <div className="map-hint">
          🖱️ Click on the map to pick a node
        </div>
      )}
    </div>
  );
}
