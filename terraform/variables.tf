variable "aws_region" {
  description = "Region used only if this optional example is deliberately deployed."
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "Prefix used for the example resources."
  type        = string
  default     = "cloudops-platform"
}

variable "instance_type" {
  description = "EC2 instance size for the optional single-host demo."
  type        = string
  default     = "t3.micro"
}

variable "key_name" {
  description = "Existing EC2 key pair name; Terraform does not create a key."
  type        = string
}

variable "allowed_ssh_cidr" {
  description = "Single trusted IPv4 CIDR allowed to reach SSH."
  type        = string
  validation {
    condition     = can(cidrnetmask(var.allowed_ssh_cidr)) && var.allowed_ssh_cidr != "0.0.0.0/0"
    error_message = "Set a valid, restricted IPv4 CIDR; public SSH access is rejected."
  }
}

variable "application_port" {
  description = "Public TCP port mapped to the service on the host."
  type        = number
  default     = 80
  validation {
    condition     = var.application_port >= 1 && var.application_port <= 65535
    error_message = "application_port must be between 1 and 65535."
  }
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
  default     = 7
}
