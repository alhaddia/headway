# Headway

Replay a transit route and find the moments the vehicle feed goes quiet or a position jumps farther than a bus can travel.

The map and the findings API use `data/sample.jsonl`, a short made-up trace on Ann Arbor coordinates. It is there so the app and the tests run without a network. `python -m headway.record` can append live MBTA bus positions to a separate file.

## Run

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest
.venv/bin/uvicorn headway.api:app --reload
```

In another terminal:

```sh
cd web
npm install
npm test
npm run dev
```

Open http://127.0.0.1:5173. The page reads the API through the Vite proxy. Gaps are drawn as dashed lines and jumps as solid lines between the two reports that bound them. The published replay is at https://alhaddia.github.io/headway/ and uses the same sample when the API is not running.

## Record a live feed

```sh
.venv/bin/python -m headway.record data/live.jsonl --samples 20 --interval 30
```

That asks the MBTA v3 API for bus positions. Point `headway/api.py` at that file if you want the map to play the recording.

## What the checks do

- A gap is 180 seconds or more between two reports from the same vehicle.
- A jump is faster than 45 meters per second, about 100 mph.
- The replay shows a vehicle only when its latest report is within 45 seconds of the playhead.
