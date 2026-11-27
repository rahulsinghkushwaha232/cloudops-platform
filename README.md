# CloudOps Platform

[![Application CI](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/ci.yml)
[![Publish Service Image](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/publish-image.yml/badge.svg)](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/publish-image.yml)
[![Supply Chain Checks](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/security.yml/badge.svg)](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/security.yml)
[![Terraform Validation](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/terraform-validate.yml/badge.svg)](https://github.com/rahulsinghkushwaha232/cloudops-platform/actions/workflows/terraform-validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A local-first DevOps learning project by Rahul Singh Kushwaha. It packages a small Node.js HTTP service, runs it with Docker Compose, measures it with Prometheus and Grafana, and demonstrates CI, container publishing, security scanning, Kubernetes manifests, and optional AWS infrastructure examples. AWS deployment is documented only; this repository does not automatically deploy to EC2.

## Features

- Express service with `/`, `/health`, `/ready`, `/version`, and `/metrics` endpoints.
- Environment-based configuration, request IDs, structured logs, and input/config validation.
- Multi-stage, non-root Docker image and Compose stack with Prometheus and Grafana.
- Unit and smoke tests, GitHub Actions checks, GHCR publishing, Trivy image scanning, and Checkov IaC scanning.
- Optional Kubernetes manifests and modular Terraform examples. Neither is required for local use.

## Architecture

```mermaid
flowchart LR
  Dev[Developer] -->|commit or pull request| GH[GitHub repository]
  GH --> GHA[GitHub Actions<br/>lint, tests, build, scans]
  GHA -->|main branch image| Registry[GHCR]
  Registry -. optional manual pull .-> Host[EC2 with Docker]
  Host -->|container logs| Logs[CloudWatch Logs]
  Host -->|CPU, memory, disk metrics| Metrics[CloudWatch Metrics]
  Metrics --> Alarm[CloudWatch Alarm]
  Alarm -. optional notification .-> SNS[SNS]
```

Actions currently validate the project and publish images to GHCR. They do not deploy to EC2. The Terraform example configures an EC2 host, CloudWatch logging/metrics, and a CPU alarm; an SNS topic and dashboard require separate setup.

## Technology stack

| Area | Technology |
|---|---|
| Service and tests | Node.js 22+, Express 5, Node test runner |
| Packaging/local stack | Docker, Docker Compose |
| Local observability | Prometheus, Grafana |
| CI and image registry | GitHub Actions, GHCR |
| Security checks | Trivy, Checkov |
| Optional orchestration/IaC | Kubernetes, kind, Terraform, AWS EC2 and CloudWatch |

## Repository layout

```text
.
├── .github/workflows/       # CI, GHCR, security, Terraform validation
├── docs/                    # Architecture and operator runbook
├── k8s/                     # Optional Kubernetes manifests
├── monitoring/              # Prometheus rules/config and Grafana dashboard
├── scripts/                 # Smoke and local-cluster helpers
├── src/                     # Application, config, and logging
├── terraform/               # Optional AWS modules/examples
├── tests/                   # Unit tests
├── docker-compose.yml
├── Dockerfile
└── server.js
```

## Prerequisites

- Docker Desktop with Docker Compose v2
- Node.js 22 or newer and npm
- Git (optional for cloning)
- PowerShell 5.1 commands below; adapt paths if you use another shell

## Quick start (local)

From the project root:

```powershell
npm ci
docker compose up -d --build --wait
npm run smoke-test
```

Open the service at [http://localhost:3000](http://localhost:3000), health at `/health`, and metrics at `/metrics`. Prometheus is at [http://localhost:9090](http://localhost:9090); Grafana is at [http://localhost:3001](http://localhost:3001). The local Grafana login defaults to `admin` / `local-only-change-me` unless overridden in `.env`. This is a local example value, not a production credential. To stop the stack, run `docker compose down`.

Useful development commands:

```powershell
npm test
npm run test:coverage
npm run lint
npm run smoke-test
docker compose build
```

## CI/CD flow

Four workflows are defined under `.github/workflows/`: CI checks syntax, tests, audit, and image build; image publishing sends commit-SHA and `latest` tags to GHCR on `main`; security scans the image and Terraform; Terraform validation runs formatting/validation with the remote backend disabled. Publishing requires no hardcoded registry secret because it uses the workflow token. Workflows do not deploy to AWS.

## Deployment and rollback

Use Compose for the supported local run. For an optional AWS exercise, review [docs/runbook.md](docs/runbook.md) and the Terraform examples first. No Terraform plan or apply is part of this project’s verification. The EC2 example expects a trusted SSH CIDR and key pair. After provisioning independently, an operator can pull a chosen GHCR tag and run the container manually; keep the previous image tag available so rollback means stopping the new container and starting the old tag. No current workflow consumes `EC2_HOST`, `EC2_USER`, or `SSH_PRIVATE_KEY`; setting those secrets alone does not enable deployment.

## Monitoring and observability

The service exposes Prometheus request/error/latency metrics at `/metrics`. Compose provisions Prometheus scraping the service and a Grafana dashboard. Alert rules cover service availability, HTTP error rate, latency, and pod restarts when Kubernetes metrics are connected. The optional Terraform example sends container logs to CloudWatch Logs and host metrics to CloudWatch; it defines a high-CPU alarm. An SNS topic/dashboard is not provisioned by the current Terraform.

## Cost notes

Docker Compose and local tools are free aside from the computer’s resources. GHCR and GitHub Actions usage depends on account plan and package visibility. AWS EC2, EBS, data transfer, CloudWatch ingestion/retention, alarms, and SNS may incur charges. Keep AWS steps optional and review current pricing before provisioning.

## Security notes

- Never commit `.env`, credentials, private keys, Terraform state, or real `.tfvars` files.
- `.env.example` and `terraform/tfvars.example` contain placeholders/local examples only.
- SSH ingress in the Terraform example is restricted to a caller-provided CIDR; replace the documentation IP before any deployment.
- Workflows use pinned action revisions and scoped GitHub token permissions where applicable.
- The local Grafana password is for local learning only. Use managed secrets and rotate credentials for any real deployment.

## Troubleshooting

- `npm ci` says no lockfile: run it from the project root, where `package-lock.json` lives—not `C:\Windows\System32`.
- Docker command cannot connect: start Docker Desktop, wait for the engine, then retry Compose.
- Port is occupied: stop the process using 3000, 3001, or 9090, or adjust the corresponding Compose port mapping.
- Grafana rejects the password after a prior login: its database persists in a volume. Reset the local admin password with `docker compose exec grafana grafana cli --homepath "/usr/share/grafana" admin reset-admin-password "local-only-change-me"`.
- Prometheus target is down: check `docker compose ps` and `http://localhost:3000/health`; Compose uses the internal service name `app:3000`.
- Kubernetes HPA has unknown CPU: install metrics-server in the local cluster. Pod-restart alert data also needs kube-state-metrics.
- Terraform validation needs provider downloads on first use; run only the documented backend-free initialization for local validation.

## Improvements over the reference

This version emphasizes a free local feedback loop with Compose, includes readiness and metrics endpoints plus smoke tests, and adds a provisioned local Prometheus/Grafana view. It also documents optional Kubernetes exercises and separates AWS examples from routine verification. GHCR publication is automated, while AWS deployment remains an explicit manual extension so credentials and cloud costs are not needed for the default workflow.

## Future improvements

- Add a deployment workflow only after establishing protected environments, OIDC or short-lived credentials, and tested rollback automation.
- Provision an optional CloudWatch dashboard and SNS notification path.
- Add end-to-end tests, coverage thresholds, and dependency update automation.
- Add a small local Kubernetes profile with metrics-server and kube-state-metrics.

## Screenshots

See [SCREENSHOT_CHECKLIST.md](SCREENSHOT_CHECKLIST.md) for exact capture steps. Add your images at these placeholders when you capture them:

- `docs/screenshots/compose-healthy.png` — local services running
- `docs/screenshots/tests-coverage.png` — passing tests and coverage summary
- `docs/screenshots/actions-green.png` — successful GitHub Actions run
- `docs/screenshots/trivy-scan.png` — successful Trivy scan
- `docs/screenshots/terraform-validate.png` — Terraform validation output
- `docs/screenshots/cloudwatch-alarm.png` — optional AWS dashboard/alarm
