resource "aws_cloudwatch_log_group" "service" {
  name              = "/${var.name}/application"
  retention_in_days = var.retention_in_days
  tags              = { Project = var.name }
}
