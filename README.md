# CloudOps Platform

An original, local-first operations demo by Rahul Singh Kushwaha (`rahulsinghkushwaha232`). It packages a small HTTP service with request metrics and a local Prometheus/Grafana monitoring stack. The default workflow needs Docker only; no cloud resources are created.

## Start the stack

Requirements: Docker Engine or Docker Desktop with the Compose plugin. From the project root:

```sh
cp .env.example .env  # optional; defaults also work
make up
```

The first run builds the application image and downloads the Prometheus and Grafana images. Open:

- Service: <http://localhost:3000>
- Health: <http://localhost:3000/health>
- Readiness: <http://localhost:3000/ready>
- Build version: <http://localhost:3000/version>
- Metrics: <http://localhost:3000/metrics>
- Prometheus: <http://localhost:9090>
- Grafana: <http://localhost:3001> (local default login: `admin` / `local-only-change-me`)

Set local port overrides or log verbosity in `.env`. Never put real credentials in `.env.example`; `.env` is ignored by Git. Change the default local Grafana password before exposing the dashboard beyond your own machine.

## Development commands

```sh
npm ci
make test
make lint
make build
make smoke-test
make down
```

`make down` stops and removes the Compose containers and network while keeping named data volumes. The application emits structured JSON logs to stdout; inspect them with `docker compose logs -f app`. Request errors include a request ID, and the same ID appears in the response header and log record.

`make smoke-test` builds and starts the local stack, checks the home, health, readiness, version, and metrics endpoints, and waits for Prometheus to report the service scrape as healthy. The stack stays available for inspection; run `make down` when finished.

## Local Kubernetes

With Docker Desktop, `kind`, and `kubectl` installed, build and load the image and apply the namespaced workload:

```powershell
./scripts/kind-up.ps1
kubectl -n cloudops port-forward service/cloudops-service 3000:3000
```

The manifests include a two-replica Deployment, ClusterIP Service, ConfigMap, clearly marked example Secret, health probes, CPU/memory requests and limits, HPA, and NetworkPolicy. The HPA requires a metrics API such as metrics-server to receive CPU samples. The example Secret contains no application credential and should be replaced with a locally managed Secret if needed.

## Infrastructure example

`terraform/` is an optional AWS learning example for a single EC2 host, security group, instance role, CloudWatch logs/metrics, and CPU alarm. It uses the existing default VPC; SSH requires a restricted CIDR. `terraform/tfvars.example` shows input names, and `terraform/backend.tf.example` documents a remote-state configuration without enabling it. AWS resources can incur charges. Do not run this project against AWS as part of the local workflow; the Terraform was validated with backend initialization disabled and no plan or apply.

## Service behavior

- `GET /` returns a short service landing response.
- `GET /health` reports whether the process is responding.
- `GET /ready` reports whether the service can receive traffic.
- `GET /version` returns the configured build label and service name.
- `GET /metrics` exposes request totals, response duration histograms, and Node.js process metrics for Prometheus.

The service validates `PORT`, `APP_VERSION`, and `LOG_LEVEL` at startup. Request bodies are size-limited and malformed JSON receives a safe client error. Unknown paths return a structured 404 response.

## Project notes

- [ANALYSIS.md](ANALYSIS.md) summarizes the reference study.
- [PLAN.md](PLAN.md) tracks the intended feature set and build progress.
- [monitoring/README.md](monitoring/README.md) explains the local dashboard, alerts, and troubleshooting.
- GitHub Actions checks pull requests and `main`, publishes SHA and `latest` image tags to GHCR on `main` using the workflow-scoped `GITHUB_TOKEN`, and runs Trivy and Checkov scans. The Terraform workflow uses backend-free validation. None of these workflows deploys to AWS.
- Terraform examples are for a future learning phase. This local workflow does not apply Terraform or access AWS.
