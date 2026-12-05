import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { formatClock, formatDuration } from './format';
import { setRoute, setTime, type RootState } from './store';

type Vehicle = {
  vehicle_id: string;
  route_id: string;
  lat: number;
  lon: number;
  timestamp: number;
};

type Findings = {
  gaps: { vehicle_id: string; route_id: string; start: number; seconds: number }[];
  jumps: { vehicle_id: string; route_id: string; timestamp: number; meters: number }[];
};

export function MapPage() {
  const { routeId } = useParams();
  const dispatch = useDispatch();
  const time = useSelector((state: RootState) => state.replay.time);
  const route = useSelector((state: RootState) => state.replay.routeId);
  const [bounds, setBounds] = useState({ start: time, end: time });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [findings, setFindings] = useState<Findings>({ gaps: [], jumps: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    if (routeId && routeId !== route) dispatch(setRoute(routeId));
  }, [routeId, route, dispatch]);

  useEffect(() => {
    fetch('/api/range')
      .then((response) => {
        if (!response.ok) throw new Error('API is not running');
        return response.json();
      })
      .then((payload: { start: number; end: number }) => {
        setBounds(payload);
        dispatch(setTime(payload.start));
      })
      .catch((reason: Error) => setError(reason.message));
    fetch('/api/findings')
      .then((response) => response.json())
      .then(setFindings)
      .catch(() => undefined);
  }, [dispatch]);

  useEffect(() => {
    const query = new URLSearchParams({ t: String(time), route_id: route });
    fetch(`/api/vehicles?${query}`)
      .then((response) => response.json())
      .then(setVehicles)
      .catch(() => setVehicles([]));
  }, [time, route]);

  return (
    <div className="app">
      <aside>
        <h1>Headway</h1>
        <p className="muted">Route {route}. Sample trace, not a live feed.</p>
        {error ? <p>{error}. Start the API, then reload.</p> : null}
        <p>{formatClock(time)}</p>
        <input
          type="range"
          min={bounds.start}
          max={bounds.end}
          value={time}
          onChange={(event) => dispatch(setTime(Number(event.target.value)))}
        />
        <p className="muted">{vehicles.length} vehicles on the map</p>
        <h2>Gaps</h2>
        {findings.gaps.map((gap) => (
          <Link
            className="jump"
            key={`${gap.vehicle_id}-${gap.start}`}
            to={`/route/${gap.route_id}`}
            onClick={() => dispatch(setTime(gap.start))}
          >
            {gap.vehicle_id} went quiet for {formatDuration(gap.seconds)}
          </Link>
        ))}
        <h2>Jumps</h2>
        {findings.jumps.map((jump) => (
          <button
            type="button"
            key={`${jump.vehicle_id}-${jump.timestamp}`}
            onClick={() => dispatch(setTime(jump.timestamp))}
          >
            {jump.vehicle_id} moved {jump.meters.toLocaleString()} m
          </button>
        ))}
      </aside>
      <div className="map">
        <MapContainer center={[42.28, -83.75]} zoom={13}>
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {vehicles.map((vehicle) => (
            <CircleMarker
              key={vehicle.vehicle_id}
              center={[vehicle.lat, vehicle.lon]}
              radius={8}
              pathOptions={{ color: '#2f6fde' }}
            >
              <Tooltip>
                {vehicle.vehicle_id} · route {vehicle.route_id}
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
