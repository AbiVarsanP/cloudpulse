resource "aws_secretsmanager_secret" "github_webhook" {
  name        = "cloudpulse/github-webhook-secret"
  description = "GitHub webhook signature secret for CloudPulse"

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

output "github_webhook_secret_arn" {
  description = "ARN of the GitHub webhook secret"
  value       = aws_secretsmanager_secret.github_webhook.arn
}
