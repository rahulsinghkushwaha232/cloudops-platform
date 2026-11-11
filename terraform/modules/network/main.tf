resource "aws_security_group" "service" {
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
    description = "Outbound package and image retrieval"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.name}-security-group" }
}
