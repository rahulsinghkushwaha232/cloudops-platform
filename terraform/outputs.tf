output "instance_id" {
  description = "EC2 identifier for the optional demo host."
  value       = module.compute.instance_id
}

output "public_ip" {
  description = "Public address of the optional demo host."
  value       = module.compute.public_ip
}

output "application_url" {
  description = "HTTP endpoint of the optional demo service."
  value       = "http://${module.compute.public_ip}"
}

output "log_group_name" {
  description = "CloudWatch group receiving container logs."
  value       = module.logs.log_group_name
}
