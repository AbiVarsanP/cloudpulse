resource "aws_iam_role" "ingest_event_lambda" {
  name = "CloudPulseIngestEventRole"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

resource "aws_iam_role_policy" "ingest_event_permissions" {
  name = "CloudPulseIngestEventPermissions"
  role = aws_iam_role.ingest_event_lambda.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "dynamodb:PutItem"
        ]
        Resource = aws_dynamodb_table.deployments.arn
      },
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "arn:aws:logs:${var.aws_region}:*:log-group:/aws/lambda/cloudpulse-ingest-event:*"
      },
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue"
        ]
        Resource = aws_secretsmanager_secret.github_webhook.arn
      }
    ]
  })
}

output "ingest_event_lambda_role_arn" {
  description = "IAM execution role ARN for the ingest event Lambda"
  value       = aws_iam_role.ingest_event_lambda.arn
}
