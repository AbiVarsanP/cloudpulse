resource "aws_lambda_function" "ingest_event" {
  function_name = "cloudpulse-ingest-event"
  description   = "Receives and stores GitHub Actions workflow events"

  role    = aws_iam_role.ingest_event_lambda.arn
  handler = "handler.lambda_handler"
  runtime = "python3.12"

  filename         = "${path.module}/../backend/build/ingest_event.zip"
  source_code_hash = filebase64sha256("${path.module}/../backend/build/ingest_event.zip")

  timeout     = 15
  memory_size = 128

  environment {
    variables = {
      DEPLOYMENTS_TABLE_NAME    = aws_dynamodb_table.deployments.name
      GITHUB_WEBHOOK_SECRET_ARN = aws_secretsmanager_secret.github_webhook.arn
    }
  }

  depends_on = [
    aws_iam_role_policy.ingest_event_permissions
  ]

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

output "ingest_event_lambda_name" {
  description = "CloudPulse GitHub event ingestion Lambda name"
  value       = aws_lambda_function.ingest_event.function_name
}

output "ingest_event_lambda_arn" {
  description = "CloudPulse GitHub event ingestion Lambda ARN"
  value       = aws_lambda_function.ingest_event.arn
}


resource "aws_lambda_function" "list_deployments" {
  function_name = "cloudpulse-list-deployments"
  description   = "Retrieves CloudPulse deployment history and summary"

  role    = aws_iam_role.list_deployments_lambda.arn
  handler = "handler.lambda_handler"
  runtime = "python3.12"

  filename         = "${path.module}/../backend/build/list_deployments.zip"
  source_code_hash = filebase64sha256("${path.module}/../backend/build/list_deployments.zip")

  timeout     = 15
  memory_size = 128

  environment {
    variables = {
      DEPLOYMENTS_TABLE_NAME = aws_dynamodb_table.deployments.name
    }
  }

  depends_on = [
    aws_iam_role_policy.list_deployments_permissions
  ]

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

output "list_deployments_lambda_name" {
  description = "CloudPulse deployment retrieval Lambda name"
  value       = aws_lambda_function.list_deployments.function_name
}


resource "aws_lambda_function" "get_metrics" {
  function_name = "cloudpulse-get-metrics"
  description   = "Retrieves CloudPulse AWS infrastructure metrics"

  role    = aws_iam_role.get_metrics_lambda.arn
  handler = "handler.lambda_handler"
  runtime = "python3.12"

  filename         = "${path.module}/../backend/build/get_metrics.zip"
  source_code_hash = filebase64sha256("${path.module}/../backend/build/get_metrics.zip")

  timeout     = 30
  memory_size = 128

  depends_on = [
    aws_iam_role_policy.get_metrics_permissions
  ]

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

output "get_metrics_lambda_name" {
  description = "CloudPulse CloudWatch metrics Lambda name"
  value       = aws_lambda_function.get_metrics.function_name
}
