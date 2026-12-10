resource "aws_cognito_user_pool" "cloudpulse" {
  name = "cloudpulse-user-pool"

  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length                   = 8
    require_lowercase                = true
    require_uppercase                = true
    require_numbers                  = true
    require_symbols                  = true
    temporary_password_validity_days = 7
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

resource "aws_cognito_user_pool_client" "cloudpulse" {
  name         = "cloudpulse-web-client"
  user_pool_id = aws_cognito_user_pool.cloudpulse.id

  generate_secret = false

  explicit_auth_flows = [
    "ALLOW_USER_SRP_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH"
  ]

  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 30

  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }

  enable_token_revocation       = true
  prevent_user_existence_errors = "ENABLED"
}

output "cognito_user_pool_id" {
  description = "CloudPulse Cognito User Pool ID"
  value       = aws_cognito_user_pool.cloudpulse.id
}

output "cognito_client_id" {
  description = "CloudPulse Cognito Web App Client ID"
  value       = aws_cognito_user_pool_client.cloudpulse.id
}

output "cognito_issuer_url" {
  description = "CloudPulse Cognito JWT issuer URL"
  value       = "https://cognito-idp.${var.aws_region}.amazonaws.com/${aws_cognito_user_pool.cloudpulse.id}"
}
