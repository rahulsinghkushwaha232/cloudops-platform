resource "aws_cloudwatch_log_group" "service" {
  #checkov:skip=CKV_AWS_158:Uses AWS-managed default encryption to avoid customer-managed KMS key charges in a demo.
  #checkov:skip=CKV_AWS_338:Retention defaults to 7 days via var.retention_in_days to minimize demo log storage costs.
  name              = "/${var.name}/application"
  retention_in_days = var.retention_in_days
  tags              = { Project = var.name }
}
