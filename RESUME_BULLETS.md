# Resume bullets

- Built a Node.js/Express CloudOps service with health, readiness, version, and Prometheus metrics endpoints, validated environment configuration, and structured request logging; verified with five unit tests.
- Containerized the service as a multi-stage, non-root Docker image and composed it with Prometheus and Grafana; a local smoke test checks service endpoints and monitoring availability.
- Added four GitHub Actions workflows for CI, GHCR publishing, Trivy/Checkov security scans, and Terraform validation; image publication is configured for the main branch.
- Authored optional Kubernetes manifests and modular Terraform examples for an EC2-based CloudWatch setup, keeping AWS provisioning outside the verified local workflow.
