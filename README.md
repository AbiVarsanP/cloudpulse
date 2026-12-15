# CloudPulse

### AWS Deployment & Infrastructure Intelligence Platform

CloudPulse is a cloud-based monitoring dashboard that collects GitHub Actions workflow events and presents CI/CD activity alongside selected AWS infrastructure metrics.

It helps developers understand workflow execution history, identify failed runs, and monitor the health of the AWS Lambda functions powering the platform.

## Features

- **CI/CD Tracking:** Collect GitHub Actions workflow events through a secure webhook.
- **Deployment Dashboard:** View workflow history, repository details, branches, commits, and execution status.
- **Analytics:** Track successful and failed workflow runs.
- **Infrastructure Monitoring:** View invocation, error, throttle, and duration metrics for selected Lambda functions.
- **Authentication:** Secure dashboard API access using Amazon Cognito.
- **Webhook Security:** Verify incoming GitHub events using HMAC-SHA256 signatures.
- **Automated Frontend Deployment:** Build and publish the frontend to Amazon S3 and invalidate CloudFront cache through GitHub Actions.
- **Infrastructure as Code:** Provision AWS infrastructure using Terraform.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Python 3.12, AWS Lambda |
| API | Amazon API Gateway |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito |
| Monitoring | Amazon CloudWatch |
| Hosting | Amazon S3, CloudFront |
| Infrastructure as Code | Terraform |
| CI/CD Automation | GitHub Actions |
| Deployment Authentication | GitHub OIDC |

## Architecture

GitHub Actions → Secure Webhook → API Gateway → AWS Lambda → DynamoDB

CloudPulse dashboard → Amazon CloudFront → Amazon S3

Dashboard authentication → Amazon Cognito → Protected API endpoints

Infrastructure monitoring → AWS Lambda → Amazon CloudWatch

## Current Monitoring Scope

CloudPulse currently monitors its own selected Lambda functions:

- `cloudpulse-ingest-event`
- `cloudpulse-list-deployments`

It collects workflow events from the configured GitHub repository. Multi-user repository onboarding and isolated monitoring for separate organizations are not currently implemented.

## Security

- Cognito JWT authentication for dashboard API endpoints.
- HMAC-SHA256 verification for incoming webhook events.
- GitHub Actions authentication through AWS IAM OIDC.
- Least-privilege IAM policies for application roles.
- Private S3 bucket with CloudFront Origin Access Control.
- HTTPS redirection through CloudFront.
- API Gateway throttling.

## Infrastructure Deployment

AWS infrastructure is managed using Terraform in the `infra/` directory.

The frontend is built using Vite and deployed to Amazon S3, with CloudFront cache invalidation handled by GitHub Actions.

## Future Enhancements

- Amazon SNS failure notifications.
- Multi-user and organization-level monitoring.
- Repository onboarding and configuration.
- Expanded AWS infrastructure monitoring.
- Deployment failure insights and recommendations.

## Project Status

CloudPulse is an implemented AWS project prototype with a production-hosted dashboard, authenticated APIs, GitHub Actions integration, and Terraform-managed infrastructure.