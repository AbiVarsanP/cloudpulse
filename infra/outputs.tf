output "deployments_table_name" {
  description = "DynamoDB deployment table name"
  value       = aws_dynamodb_table.deployments.name
}

output "deployments_table_arn" {
  description = "DynamoDB deployment table ARN"
  value       = aws_dynamodb_table.deployments.arn
}
