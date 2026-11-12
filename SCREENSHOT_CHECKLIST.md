# Screenshot checklist

Capture each item from the project root. Redact usernames, repository secrets, account IDs, public IPs, and other identifying values before sharing.

1. **Docker Compose running:** show app, Prometheus, and Grafana healthy. Run `docker compose up -d --build --wait`, then `docker compose ps`.
2. **Tests with coverage:** show passing tests and the generated coverage summary. Run `npm ci`, then `npm run test:coverage`.
3. **GitHub Actions green runs:** after creating the GitHub repository and pushing, run `gh run list --limit 10` and `gh run view <RUN_ID>` for a successful run.
4. **Trivy scan result:** after the security workflow completes, run `gh run list --workflow security.yml --limit 5` and `gh run view <RUN_ID> --log`; capture the successful Trivy step.
5. **Terraform validate output:** from the `terraform` directory run `terraform init -backend=false`, then `terraform fmt -check -recursive`, then `terraform validate`.
6. **CloudWatch dashboard/alarm (only if you deploy to AWS):** after provisioning/configuring the optional AWS setup, run `aws cloudwatch describe-alarms --alarm-names cloudops-platform-high-cpu --region <your-region>` and `aws cloudwatch get-dashboard --dashboard-name <your-dashboard-name> --region <your-region>`. The alarm example exists, but a dashboard and SNS path need separate setup.
