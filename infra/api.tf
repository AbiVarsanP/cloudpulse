resource "aws_apigatewayv2_api" "cloudpulse" {
  name          = "cloudpulse-api"
  protocol_type = "HTTP"

  description = "CloudPulse GitHub Actions webhook API"

  cors_configuration {
    allow_origins = [
      "http://localhost:5173",
      "https://ddb7m89ch6d1p.cloudfront.net"
    ]

    allow_methods = [
      "GET",
      "POST",
      "OPTIONS"
    ]

    allow_headers = [
      "authorization",
      "content-type",
      "x-github-event",
      "x-hub-signature-256"
    ]

    max_age = 300
  }

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

# GitHub webhook integration
resource "aws_apigatewayv2_integration" "ingest_event" {
  api_id = aws_apigatewayv2_api.cloudpulse.id

  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.ingest_event.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

# Public GitHub webhook route
resource "aws_apigatewayv2_route" "webhook" {
  api_id    = aws_apigatewayv2_api.cloudpulse.id
  route_key = "POST /webhook"
  target    = "integrations/${aws_apigatewayv2_integration.ingest_event.id}"
}

# API Gateway stage
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.cloudpulse.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 10
    throttling_rate_limit  = 5
  }

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

# Lambda permission for webhook
resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.ingest_event.function_name
  principal     = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.cloudpulse.execution_arn}/*/*"
}

output "api_gateway_endpoint" {
  description = "CloudPulse API Gateway HTTPS endpoint"
  value       = "${aws_apigatewayv2_api.cloudpulse.api_endpoint}/webhook"
}

# Deployments integration
resource "aws_apigatewayv2_integration" "list_deployments" {
  api_id = aws_apigatewayv2_api.cloudpulse.id

  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.list_deployments.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

# Protected deployments route
resource "aws_apigatewayv2_route" "list_deployments" {
  api_id    = aws_apigatewayv2_api.cloudpulse.id
  route_key = "GET /deployments"
  target    = "integrations/${aws_apigatewayv2_integration.list_deployments.id}"

  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_lambda_permission" "api_gateway_list_deployments" {
  statement_id  = "AllowAPIGatewayListDeployments"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.list_deployments.function_name
  principal     = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.cloudpulse.execution_arn}/*/*"
}

# CloudWatch metrics integration
resource "aws_apigatewayv2_integration" "get_metrics" {
  api_id = aws_apigatewayv2_api.cloudpulse.id

  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.get_metrics.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

# Protected metrics route
resource "aws_apigatewayv2_route" "get_metrics" {
  api_id    = aws_apigatewayv2_api.cloudpulse.id
  route_key = "GET /metrics"
  target    = "integrations/${aws_apigatewayv2_integration.get_metrics.id}"

  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito.id
}

resource "aws_lambda_permission" "api_gateway_get_metrics" {
  statement_id  = "AllowAPIGatewayGetMetrics"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.get_metrics.function_name
  principal     = "apigateway.amazonaws.com"

  source_arn = "${aws_apigatewayv2_api.cloudpulse.execution_arn}/*/*"
}

output "get_metrics_endpoint" {
  description = "CloudPulse CloudWatch metrics API endpoint"
  value       = "${aws_apigatewayv2_api.cloudpulse.api_endpoint}/metrics"
}

# Cognito JWT authorizer
resource "aws_apigatewayv2_authorizer" "cognito" {
  api_id           = aws_apigatewayv2_api.cloudpulse.id
  name             = "cloudpulse-cognito-authorizer"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    audience = [
      aws_cognito_user_pool_client.cloudpulse.id
    ]

    issuer = "https://cognito-idp.${var.aws_region}.amazonaws.com/${aws_cognito_user_pool.cloudpulse.id}"
  }
}
