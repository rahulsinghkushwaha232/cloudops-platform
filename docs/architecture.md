# Architecture

This project has a local application path and optional infrastructure exercises. The normal path is Docker Compose; Terraform and Kubernetes are examples for learning and are not required to run the service.

## Delivery and runtime

```mermaid
flowchart LR
  Dev[Developer] --> GH[GitHub]
  GH --> Actions[GitHub Actions<br/>checks and scans]
  Actions -->|publish on main| GHCR[GHCR]
  GHCR -. operator pulls image .-> EC2[EC2 with Docker]
  EC2 -->|awslogs| CWL[CloudWatch Logs]
  EC2 -->|agent metrics| CWM[CloudWatch Metrics]
  CWM --> Alarm[CloudWatch Alarm]
  Alarm -. optional .-> SNS[SNS]
```

The GitHub workflows currently run CI, publish images to GHCR, scan images/IaC, and validate Terraform. There is no EC2 deployment job. The EC2 path is a separately operated extension. In local development, Compose starts the Express service, Prometheus, and Grafana. Prometheus scrapes `app:3000/metrics`; Grafana reads Prometheus as its data source. HTTP requests pass through Express routes and produce structured logs and request metrics.

## Components and data flow

1. `src/config.js` reads and validates environment configuration at startup.
2. `src/app.js` defines the HTTP routes, health/readiness responses, and metrics instrumentation.
3. `src/logger.js` emits structured request/application logs to stdout for container collection.
4. Docker builds a minimal runtime image and runs the service as a non-root user. Compose publishes local ports and provides health-aware startup.
5. Prometheus scrapes the app and evaluates rules. Grafana provisions a dashboard against Prometheus.
6. In the optional AWS layout, EC2 runs Docker, the logging driver sends container output to CloudWatch Logs, and CloudWatch Agent publishes host memory/disk metrics. EC2 basic metrics provide CPU data for the configured alarm. SNS and a CloudWatch dashboard are not provisioned by the current Terraform.

## Repository map

- `.github/workflows/`: CI, GHCR publication, security scanning, Terraform validation.
- `src/`, `server.js`: Node.js service and entry point.
- `tests/`: unit tests; `scripts/smoke-test.js` checks a running local stack.
- `monitoring/`: Prometheus configuration/rules and Grafana dashboard provisioning.
- `k8s/`: optional namespace-scoped manifests, service, deployment, HPA, and network policy.
- `terraform/`: modular optional AWS infrastructure and examples.
- `docs/runbook.md`: operator commands, optional deployment/rollback, and troubleshooting.

## Improvements over the reference

- Adds a predictable free local run path with Docker Compose and a smoke test.
- Exposes `/ready` and `/metrics`, with structured request logs and validated environment settings.
- Provides local Prometheus and Grafana provisioning for immediate observability.
- Includes optional Kubernetes manifests and Terraform while keeping cloud provisioning out of verification.
- Uses pinned GitHub Actions revisions and adds image/IaC scanning and backend-free Terraform validation.
- Restricts Terraform SSH ingress to a configured source CIDR. The tradeoff is that EC2 deployment and rollback remain operator-run, rather than automated.
