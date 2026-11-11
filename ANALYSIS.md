# CloudOps Platform Reference Analysis

This document records the behavior and structure of the local reference repository at `../reference-cloudops-platform`. It is a study guide for an independent implementation; the reference is used for scope and architecture only.

## Purpose

The reference is a small containerized Node.js service used to demonstrate an end-to-end CloudOps delivery path: validate an application, build and publish a Docker image, deploy it to an AWS virtual machine, and observe it through CloudWatch. It is an operations demo rather than a feature-rich product.

## Architecture and data flow

```text
Developer push / pull request
        |
        v
GitHub Actions: npm install -> tests -> syntax check -> dependency audit -> Docker build
        |
        +-- pull request ----------------------> build image only; no publish/deploy
        |
        +-- push to main -> publish SHA + latest tags to GHCR
                            -> SSH to EC2 with strict host verification
                            -> pull SHA-tagged image, replace container, probe /health
                            -> on probe failure, restore prior image

Browser -> EC2 public IP:80 -> Docker container:3000 -> Express routes
                                      |
                                      +-> awslogs driver -> CloudWatch Logs

EC2 CloudWatch Agent -> CloudWatch custom memory/disk metrics
EC2 basic metrics ------> CloudWatch CPU metric -> Terraform CPU alarm
```

Terraform uses the default VPC and one of its subnets, selects a current Ubuntu 22.04 AMI, and provisions an EC2 instance, security group, instance profile/IAM permissions, CloudWatch log group, and CPU alarm. EC2 user data installs Docker and the CloudWatch Agent, then configures memory and root disk metrics. The dashboard and optional SNS email subscription are documented as console setup steps rather than Terraform resources.

## Technology stack

- Application: Node.js 22, Express 5, npm.
- Container: Docker, `node:22-alpine` base image, non-root `node` runtime user.
- CI/CD and registry: GitHub Actions, GitHub Container Registry (GHCR), SSH deployment to Ubuntu on AWS EC2.
- Infrastructure as code: Terraform >= 1.5 with HashiCorp AWS provider `~> 5.0`.
- Cloud operations: AWS EC2, IAM, VPC/security groups, CloudWatch Logs, CloudWatch Agent custom metrics, CloudWatch alarm; optional SNS notifications.
- Tests: Node's built-in test runner and assertions. Syntax is checked with `node --check`; dependency security is checked with `npm audit`.

The reference does not contain Java, Python, Kubernetes manifests, Helm charts, or a Kubernetes deployment. Its deployment target is a single EC2 host running Docker.

## Folder structure

```text
.
├── .github/workflows/deploy.yml   # CI, image publication, SSH deploy and rollback
├── monitoring/README.md           # CloudWatch dashboard, alarm and troubleshooting runbook
├── terraform/
│   ├── main.tf                    # EC2, IAM, network, logs, agent config and alarm
│   ├── outputs.tf                 # instance ID, IP, URL and log group outputs
│   ├── variables.tf               # region, instance type, key pair and SSH CIDR inputs
│   ├── versions.tf                # Terraform/provider requirements and AWS region
│   └── .terraform.lock.hcl        # pinned provider selections/checksums
├── tests/health.test.js           # route behavior tests
├── .dockerignore
├── .gitignore
├── Dockerfile
├── package.json / package-lock.json
├── README.md
└── server.js                      # Express application and HTTP routes
```

There is no separate `docs/`, `scripts/`, Kubernetes, or Helm directory in the inspected reference. The Terraform lockfile is present; Terraform state and `terraform.tfvars` are explicitly excluded from version control.

## Application and feature list

The Express service listens on `PORT` (default 3000) on all interfaces and exposes:

- `GET /`: a plain text application home response.
- `GET /health`: HTTP 200 JSON health status with service name and timestamp.
- `GET /version`: HTTP 200 JSON containing `APP_VERSION` (or `local-development`), service name, and timestamp.

The tests verify the health response and that the home page names the application. During EC2 deployment the image SHA is passed as `APP_VERSION`.

Delivery and operations features include SHA-addressable container images, a `latest` convenience tag, strict SSH known-host checking, deployment health probes with rollback to the previously running image, automatic container restart policy, CloudWatch log forwarding, custom host memory/disk metrics, and a CPU threshold alarm.

## CI/CD flow

The `CloudOps CI-CD` workflow runs on pull requests targeting `main` and pushes to `main`. It checks out the repository, configures Node 22 with npm caching, runs `npm ci`, `npm test`, `npm run lint`, and `npm run audit`, then builds the Docker image. Pull requests do not publish or deploy. A `main` push logs in to GHCR with the GitHub token and publishes both the commit SHA tag and `latest`.

For `main` pushes, the workflow checks for `EC2_HOST`, `EC2_SSH_KEY`, and `EC2_KNOWN_HOSTS`, loads the key into an SSH agent, configures `known_hosts`, and connects as `ubuntu` with strict host key checking. The remote host pulls the immutable SHA image, records the old image if present, replaces the container, maps host port 80 to container port 3000, and checks `/health` for up to 12 attempts. On failure it prints recent logs and tries to restart the previous image; the job still reports failure. The workflow stops its SSH agent in an always-run cleanup step.

## Monitoring and observability

- EC2's built-in `AWS/EC2` metrics supply CPU utilization.
- The CloudWatch Agent publishes `mem_used_percent` and root filesystem `used_percent` to the `CloudOps` namespace every 60 seconds, dimensioned by instance ID.
- Docker stdout/stderr are configured to use the `awslogs` driver, log group `/cloudops/application`, and stream `cloudops-app`; Terraform sets seven-day retention.
- Terraform creates `cloudops-high-cpu`, which alarms when average CPU is above 70% for one 300-second period. It treats missing data as not breaching.
- `monitoring/README.md` describes a manually created `CloudOps-Production-Demo` dashboard with CPU, memory, disk, and application log widgets. Email notification is optional and requires creating/confirming an SNS subscription and attaching its topic ARN to the alarm.
- The runbook includes Docker inspection, agent service/log checks, and IAM identity/permission troubleshooting.

## Run locally

Requirements: Node.js 22 and npm. From the repository root:

```bash
npm ci
npm test
npm run lint
npm start
```

Then open `http://localhost:3000`; check `/`, `/health`, or `/version`. To build/run the container locally:

```bash
docker build -t cloudops-app:local .
docker run --rm -p 3000:3000 -e APP_VERSION=local cloudops-app:local
```

The container listens on port 3000. Local Docker execution does not provide the EC2 CloudWatch Agent or the AWS `awslogs` destination unless separately configured.

## Cloud account and potential charges

No AWS account is needed for local Node/npm tests or a local Docker run. An AWS account with credentials and permissions is needed to apply Terraform and run the hosted deployment. The workflow also needs a provisioned EC2 host and the three GitHub repository secrets listed above. Terraform expects an existing EC2 key pair name (`cloudops-key` by default), and the remote user must be able to run Docker.

AWS resources that can incur charges include the EC2 instance while running, attached storage, public IPv4 address/network transfer, CloudWatch log ingestion and storage, and any custom metrics or monitoring features billed in the selected region. SNS email delivery may also be billable depending on usage. Check current AWS pricing and free-tier eligibility before provisioning; destroy lab infrastructure when finished. GitHub Actions and GHCR availability/quotas depend on the repository and account plan.

## Reference notes and implementation cautions

- `variables.tf` defines and validates `allowed_ssh_cidr`, but `main.tf` does not use it: the SSH ingress rule currently allows `0.0.0.0/0`. This differs from the narrower description of that variable and should be corrected in an independent implementation.
- The application log group and IAM role policy are provisioned, but the dashboard and SNS notification wiring are manual runbook steps.
- The README recommends remote Terraform state and locking for shared use; the checked-in configuration does not configure a remote backend.
- The README advertises screenshots as useful project evidence; no screenshots or generated dashboard definition are included in the repository tree.
