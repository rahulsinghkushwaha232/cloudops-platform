resource "aws_security_group" "service" {
  #checkov:skip=CKV_AWS_260:Public HTTP demo endpoint without an ALB; SSH ingress is restricted to var.ssh_source_cidr.
  #checkov:skip=CKV2_AWS_5:Security group is attached to aws_instance.service in the compute module via module.network.security_group_id.
  name        = "${var.name}-host-access"
  description = "Restricted web and operator access for the CloudOps demo."
  vpc_id      = var.vpc_id

  ingress {
    description = "HTTP service endpoint"
    from_port   = var.application_port
    to_port     = var.application_port
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH from the configured operator network"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.ssh_source_cidr]
  }

  egress {
    description = "Outbound HTTPS for package, container image, and AWS CloudWatch endpoints"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Outbound HTTP for apt package repositories"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.name}-security-group" }
}
