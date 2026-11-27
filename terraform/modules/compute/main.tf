resource "aws_iam_role" "host" {
  name = "${var.name}-host-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "telemetry" {
  name = "${var.name}-telemetry-policy"
  role = aws_iam_role.host.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents", "logs:DescribeLogStreams"]
        Resource = "${var.log_group_arn}:*"
      },
      {
        Effect   = "Allow"
        Action   = ["cloudwatch:PutMetricData"]
        Resource = "*"
        Condition = {
          StringEquals = { "cloudwatch:namespace" = "CloudOps" }
        }
      }
    ]
  })
}

resource "aws_iam_instance_profile" "host" {
  name = "${var.name}-host-profile"
  role = aws_iam_role.host.name
}

resource "aws_instance" "service" {
  #checkov:skip=CKV_AWS_88:Single-host demo in default VPC uses a public IP directly without an ALB.
  ami                         = var.ami_id
  instance_type               = var.instance_type
  key_name                    = var.key_name
  subnet_id                   = var.subnet_id
  vpc_security_group_ids      = [var.security_group_id]
  iam_instance_profile        = aws_iam_instance_profile.host.name
  associate_public_ip_address = true
  ebs_optimized               = true
  monitoring                  = true

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    encrypted = true
  }

  user_data = templatefile("${path.module}/bootstrap.sh.tftpl", {
    log_group_name = var.log_group_name
    aws_region     = var.aws_region
  })

  depends_on = [aws_iam_role_policy.telemetry]
  tags = {
    Name        = "${var.name}-host"
    Environment = "demo"
    Project     = var.name
  }
}
