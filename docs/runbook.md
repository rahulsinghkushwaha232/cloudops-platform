# Operations runbook

## Local start and verification

From the repository root in PowerShell:

```powershell
npm ci
docker compose up -d --build --wait
npm test
npm run smoke-test
docker compose ps
```

Check `http://localhost:3000/health`, `http://localhost:3000/ready`, and `http://localhost:3000/metrics`. Prometheus is on port 9090 and Grafana on 3001. Stop the stack with `docker compose down`; named monitoring data volumes remain unless explicitly removed.

## Optional GitHub setup

Create an empty repository under your account, then from this project root set the remote and push the branch. For example, replace the URL with your own repository URL:

```powershell
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

The existing workflows run validation and publish GHCR images from `main`. They do not deploy to EC2. `EC2_HOST`, `EC2_USER`, and `SSH_PRIVATE_KEY` are not currently read by a workflow; adding them does not enable deployment. If you later add deployment automation, store these as GitHub Actions secrets and use a protected environment and verified host keys. Never paste credentials into source files or command history.

## Optional AWS deployment outline

The AWS infrastructure is an example and has not been applied. Review cost and region choices before proceeding.

1. Install/configure Terraform and AWS credentials locally. Choose a key pair and a trusted public SSH CIDR; the example rejects open SSH ingress.
2. Copy `terraform/tfvars.example` to `terraform.tfvars` in the Terraform root and set real values locally. Do not commit the copied file.
3. Configure a remote state backend using the provided backend example and your own state bucket/locking setup. The repository’s validation uses `terraform init -backend=false`, which intentionally does not configure deployment state.
4. Run `terraform init`, `terraform fmt -check -recursive`, and `terraform validate`. For a real deployment, a human operator must review a plan and separately authorize apply; those commands were not run as part of this project.
5. After provisioning, use the output address and manually install/configure Docker if the image does not already run there. GHCR packages may be private; authenticate with a least-privilege, short-lived method and do not expose tokens in shell history.
6. Pull a specific commit-SHA image from GHCR, start it with the required port and environment configuration, and check `/health` before directing traffic.

No real AWS resources were created by this project work.

## Manual EC2 rollback

Before replacing a running image, record its image tag and container configuration. If the new image fails its health check, stop the new container, restart the previous image tag with the recorded settings, and verify `/health`. Keep the last known-good image available in GHCR. The repository does not currently provide an EC2 deploy script or automated rollback workflow.

## CloudWatch alarm response

The Terraform example defines a high-CPU alarm named `cloudops-platform-high-cpu` (default project name), with a threshold above 70% over a five-minute period. Inspect EC2 CPU, CloudWatch Agent memory/disk metrics, and the application log group `/<project_name>/application` (default `/cloudops-platform/application`). Check container health and recent application errors, then compare the last deployment/image tag. If the service is unhealthy, roll back to the recorded image. An SNS topic/subscription and CloudWatch dashboard are not created by the current Terraform; configure them manually if you want notifications or a dashboard.

## Common failures and fixes

| Symptom | Fix |
|---|---|
| `npm ci` reports no lockfile | Change directory to the repository root; `package-lock.json` is there. |
| Docker daemon unavailable | Start Docker Desktop and wait until its engine is ready. |
| Compose port bind fails | Identify the process using ports 3000, 3001, or 9090 and stop it, or adjust the Compose mapping. |
| Grafana login fails after a previous password change | The database persists. Reset the local password with `docker compose exec grafana grafana cli --homepath "/usr/share/grafana" admin reset-admin-password "local-only-change-me"`. |
| Prometheus target is down | Run `docker compose ps`; verify app health and that Prometheus uses the internal `app:3000` address. |
| HPA has unknown CPU | Install metrics-server in the local Kubernetes cluster. Pod restart alert data needs kube-state-metrics. |
| Terraform cannot initialize | Check provider download connectivity. For safe local validation use `terraform init -backend=false`; do not point validation at a real backend. |
| EC2 cannot pull GHCR image | Confirm the package visibility and authenticate with a least-privilege token without putting it in source or logs. |

## Safety boundaries

The documented AWS procedure is optional. Local verification must not run `terraform plan` against real credentials or `terraform apply`. Confirm the account, region, expected charges, and security settings before any separate cloud exercise.

