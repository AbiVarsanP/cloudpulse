resource "aws_dynamodb_table" "deployments" {
  name         = "CloudPulseDeployments"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "deployment_id"

  attribute {
    name = "deployment_id"
    type = "S"
  }

  tags = {
    Name        = "CloudPulseDeployments"
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}
