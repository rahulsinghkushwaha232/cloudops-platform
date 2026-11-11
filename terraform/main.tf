data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }
  filter {
    name   = "architecture"
    values = ["x86_64"]
  }
  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

module "network" {
  source           = "./modules/network"
  name             = var.project_name
  vpc_id           = data.aws_vpc.default.id
  ssh_source_cidr  = var.allowed_ssh_cidr
  application_port = var.application_port
}

module "logs" {
  source            = "./modules/logs"
  name              = var.project_name
  retention_in_days = var.log_retention_days
}

module "compute" {
  source            = "./modules/compute"
  name              = var.project_name
  ami_id            = data.aws_ami.ubuntu.id
  instance_type     = var.instance_type
  subnet_id         = data.aws_subnets.default.ids[0]
  security_group_id = module.network.security_group_id
  key_name          = var.key_name
  aws_region        = var.aws_region
  log_group_arn     = module.logs.log_group_arn
  log_group_name    = module.logs.log_group_name
}

module "alarm" {
  source      = "./modules/alarm"
  name        = var.project_name
  instance_id = module.compute.instance_id
}
