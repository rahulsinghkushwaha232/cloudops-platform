# CloudOps Platform: Build Plan

## Goal

Build an original, resume-ready operations demo by Rahul Singh Kushwaha (`rahulsinghkushwaha232`). The project will provide a small HTTP service and a repeatable delivery/operations workflow. The default experience will run on a developer machine without AWS. AWS architecture and deployment steps will be documented for learning, but this project plan does not include applying infrastructure or deploying to AWS.

## Target structure

```text
.
├── .github/workflows/
│   ├── ci.yml                       # lint, tests, dependency audit and image build
│   ├── publish-image.yml            # GHCR publish on main; no cloud deployment
│   ├── security.yml                 # Trivy image and Checkov Terraform scans
│   └── terraform-validate.yml       # backend-free PR/push validation
├── monitoring/
│   ├── prometheus.yml               # local scrape configuration
│   ├── alerts.yml                   # service availability/resource alerts
│   └── README.md                    # dashboards and operations guide
├── k8s/                             # namespace-scoped workload, policy and autoscaling
├── terraform/
│   ├── main.tf / variables.tf / outputs.tf / versions.tf
│   └── modules/                     # network, EC2 host, logs and CPU alarm
├── tests/                           # route and health behavior tests
├── scripts/                         # local helper scripts
├── .dockerignore
├── .env.example                     # safe local defaults, no credentials
├── .gitignore
├── ANALYSIS.md                      # reference study notes
├── Dockerfile
├── LICENSE
├── Makefile
├── PLAN.md
├── README.md
├── docker-compose.yml               # application and local observability services
├── package.json / package-lock.json
└── server.js                        # original HTTP service
```

## Feature list

1. **HTTP service:** a simple home response, readiness/health endpoint, build/version metadata, and metrics endpoint.
2. **Automated checks:** focused tests, syntax/lint checks, and dependency audit through npm scripts.
3. **Container image:** reproducible Docker build with a small runtime image and non-root execution.
4. **Local platform:** Docker Compose starts the application and supporting observability services; Make targets wrap common commands.
5. **Observability:** Prometheus scrapes request metrics; Grafana shows throughput, latency, errors, and runtime measurements. Alert rules cover service availability, server error rate, latency, and Kubernetes pod restarts when kube-state-metrics is connected.
6. **Continuous integration and delivery:** pinned GitHub Actions validate pull requests and main updates, build the image, scan IaC and containers, and publish SHA/latest images to GHCR on main. There is no AWS deployment job or cloud credential requirement.
7. **Infrastructure learning:** modular Terraform describes the reference-style AWS host, restricted SSH access, CloudWatch logging/metrics and CPU alert. A backend example is provided for future shared state. The AWS path is documentation-only and must not be applied as part of this project.
8. **Project hygiene:** MIT license, safe environment template, ignore rules for secrets/state/build output, and concise operator documentation.

## Build order

1. Scaffold repository, record decisions, set ownership/license, and establish ignore/environment conventions.
2. Implement the HTTP service, configuration defaults, and endpoint tests.
3. Add npm scripts for start, test, lint, and audit; make the local development loop clear.
4. Containerize the service and add a Compose definition with health-aware startup.
5. Add Prometheus scrape/alert configuration and a Grafana dashboard; document local logs and troubleshooting.
6. Add helper scripts and Make targets for startup, shutdown, checks, and image builds.
7. Add CI checks and container build; keep AWS credentials and deployment out of the automated workflow.
8. Write the README and monitoring runbook, then review the project from a clean local setup.
9. Add Terraform examples and AWS cost/security notes as documentation for a future, separately authorized exercise; do not run `terraform apply`.

## Progress log

- 2026-11-11: Read `ANALYSIS.md`; created this local-first build plan and initial repository scaffold. No application implementation or cloud deployment has been performed.
- 2026-11-11: Implemented the HTTP service, validated environment configuration, structured request logs, Prometheus metrics, Node test coverage, multi-stage image, and local Compose services. Five tests, lint, dependency audit, Compose build/start, and `/health` and `/ready` checks passed.
- 2026-11-11: Added namespace-scoped Kubernetes manifests, a kind helper, and modular AWS Terraform examples. `terraform init -backend=false`, `terraform fmt`, `terraform validate`, and Kubernetes client dry-run passed. Two pods became Ready in the existing local kind cluster and the in-pod health request returned HTTP 200. No cloud actions were run; HPA CPU metrics remain unavailable until a metrics API is installed in the kind cluster.
- 2026-11-12: Added SHA-pinned CI, GHCR publishing, Trivy, Checkov, and backend-free Terraform validation workflows. Added service error-rate and Kubernetes restart alerts, dashboard panels, and a smoke test wired to `make smoke-test`. Workflow/monitoring YAML and dashboard JSON parsed successfully, Prometheus accepted its config and four alert rules, all five unit tests passed, and the smoke test confirmed the service endpoints and a healthy Prometheus target. No workflow was triggered and no image was published.
- 2026-11-12: Completed the README, architecture and operator runbook, evidence-based resume bullets, and screenshot checklist. Added a built-in Node coverage command. Final checks passed: lint, all five unit tests, 97.79% line coverage, Docker Compose build/start, smoke test, Terraform fmt/validate. Compose was taken down. `shellcheck` and `actionlint` were unavailable. Hygiene scan found only documented local/example placeholders; `.gitignore` covers node_modules, env files, Terraform state, and `.terraform`. No AWS resources were created and nothing was pushed.
- 2026-11-27: Re-verified the newer Terraform hardening and runtime-image changes: lint, all five tests, production dependency audit (zero high vulnerabilities), Docker build, Compose smoke test, Terraform fmt, and Terraform validate passed. App health/readiness and all Compose service health checks passed; the stack is left running. Trivy, Checkov, ShellCheck, and actionlint CLIs are unavailable locally, so those scans still need the configured GitHub workflows. No push or cloud deployment was performed.
