import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from 'react-leaflet';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import { formatClock, formatDuration, visibleAt } from './format';
import { setRoute, setTime, type RootState } from './store';

type Vehicle = {
  vehicle_id: string;
  route_id: string;
  lat: number;
  lon: number;
  timestamp: number;
};

type Gap = {
  vehicle_id: string;
  route_id: string;
  start: number;
  seconds: number;
  start_lat: number;
  start_lon: number;
  end_lat: number;
  end_lon: number;
};

type Jump = {
  vehicle_id: string;
  route_id: string;
  timestamp: number;
  meters: number;
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
};

type Findings = { gaps: Gap[]; jumps: Jump[] };

type Trace = { start: number; end: number; positions: Vehicle[]; findings: Findings };

export function MapPage() {
  const { routeId } = useParams();
  const dispatch = useDispatch();
  const time = useSelector((state: RootState) => state.replay.time);
  const route = useSelector((state: RootState) => state.replay.routeId);
  const [bounds, setBounds] = useState({ start: time, end: time });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [trace, setTrace] = useState<Vehicle[] | null>(null);
  const [findings, setFindings] = useState<Findings>({ gaps: [], jumps: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    if (routeId && routeId !== route) dispatch(setRoute(routeId));
  }, [routeId, route, dispatch]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/range')
      .then((response) => {
        if (!response.ok) throw new Error('API is not running');
        return response.json();
      })
      .then((payload: { start: number; end: number }) => {
        if (cancelled) return;
        setBounds(payload);
        dispatch(setTime(payload.start));
        return fetch('/api/findings')
          .then((response) => response.json())
          .then((payloadFindings: Findings) => {
            if (!cancelled) setFindings(payloadFindings);
          });
      })
      .catch(() =>
        fetch(`${import.meta.env.BASE_URL}trace.json`)
          .then((response) => {
            if (!response.ok) throw new Error('API is not running');
            return response.json();
          })
          .then((payload: Trace) => {
            if (cancelled) return;
            setBounds({ start: payload.start, end: payload.end });
            dispatch(setTime(payload.start));
            setFindings(payload.findings);
            setTrace(payload.positions);
          })
          .catch((reason: Error) => {
            if (!cancelled) setError(reason.message);
          })
      );
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    if (trace) {
      setVehicles(visibleAt(trace, time).filter((vehicle) => vehicle.route_id === route));
      return;
    }
    const query = new URLSearchParams({ t: String(time), route_id: route });
    fetch(`/api/vehicles?${query}`)
      .then((response) => response.json())
      .then(setVehicles)
      .catch(() => setVehicles([]));
  }, [time, route, trace]);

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
        <p className="muted">Dashed lines are gaps. Solid lines are jumps.</p>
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
          {findings.gaps
            .filter((gap) => gap.route_id === route)
            .map((gap) => (
              <Polyline
                key={`gap-${gap.vehicle_id}-${gap.start}`}
                positions={[
                  [gap.start_lat, gap.start_lon],
                  [gap.end_lat, gap.end_lon]
                ]}
                pathOptions={{ color: '#c47b00', dashArray: '6 6', weight: 3 }}
              >
                <Tooltip>
                  {gap.vehicle_id} quiet for {formatDuration(gap.seconds)}
                </Tooltip>
              </Polyline>
            ))}
          {findings.jumps
            .filter((jump) => jump.route_id === route)
            .map((jump) => (
              <Polyline
                key={`jump-${jump.vehicle_id}-${jump.timestamp}`}
                positions={[
                  [jump.from_lat, jump.from_lon],
                  [jump.to_lat, jump.to_lon]
                ]}
                pathOptions={{ color: '#c0392b', weight: 3 }}
              >
                <Tooltip>
                  {jump.vehicle_id} moved {jump.meters.toLocaleString()} m
                </Tooltip>
              </Polyline>
            ))}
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
