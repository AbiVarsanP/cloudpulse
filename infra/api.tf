
resource "aws_apigatewayv2_api" "cloudpulse" {
  name          = "cloudpulse-api"
  protocol_type = "HTTP"

  description = "CloudPulse GitHub Actions webhook API"

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

resource "aws_apigatewayv2_integration" "ingest_event" {
  api_id = aws_apigatewayv2_api.cloudpulse.id

  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.ingest_event.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "webhook" {
  api_id    = aws_apigatewayv2_api.cloudpulse.id
  route_key = "POST /webhook"
  target    = "integrations/${aws_apigatewayv2_integration.ingest_event.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.cloudpulse.id
  name        = "$default"
  auto_deploy = true

  tags = {
    Project     = var.project_name
    Environment = "development"
    ManagedBy   = "Terraform"
  }
}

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
