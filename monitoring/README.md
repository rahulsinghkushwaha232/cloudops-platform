# Local Observability Guide

The Compose environment runs Prometheus and Grafana alongside the service. It is self-contained and needs no cloud account.

## Open the tools

- Grafana: `http://localhost:3001` (defaults: `admin` / `local-only-change-me`; set local overrides in `.env`).
- Prometheus: `http://localhost:9090`.
- Service metrics: `http://localhost:3000/metrics`.

Grafana provisions the Prometheus data source and a CloudOps service dashboard at startup. Prometheus scrapes the service every 15 seconds and evaluates the rules in `alerts.yml`.

## Signals and alerts

- `cloudops_http_requests_total` counts completed requests by method, route, and response code.
- `cloudops_http_request_duration_seconds` records response duration for latency percentiles.
- Process and Node.js runtime measurements are exported by the Prometheus Node client.
- `CloudOpsServiceUnavailable` fires when the scrape target stays down for one minute.
- `CloudOpsRequestLatencyElevated` fires when p95 latency is above 500 ms for five minutes.

Application logs are JSON lines on stdout/stderr and can be inspected with `docker compose logs -f app`. Each request has a generated request ID returned in `x-request-id` and included in its log record.

## Troubleshooting

```sh
docker compose ps
docker compose logs --tail=100 app prometheus grafana
curl -fsS http://localhost:3000/health
curl -fsS http://localhost:3000/ready
curl -fsS http://localhost:9090/-/ready
```

If a host port is already occupied, change `PORT`, `PROMETHEUS_PORT`, or `GRAFANA_PORT` in the local `.env` file. To stop containers while retaining local dashboard/metric data, use `make down`; named volumes remain available.
