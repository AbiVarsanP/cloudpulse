# CloudPulse

### AWS Deployment & Infrastructure Intelligence Platform

CloudPulse is an AWS-powered monitoring dashboard that collects GitHub Actions workflow events and presents CI/CD activity alongside selected AWS infrastructure metrics.

It helps developers track workflow execution history, identify failed runs, analyze deployment activity, and monitor the health of selected AWS Lambda functions.

**Live Demo:** https://ddb7m89ch6d1p.cloudfront.net

## Features

- **CI/CD Tracking:** Collect GitHub Actions workflow events through a secure webhook.
- **Deployment Dashboard:** View workflow history, repositories, branches, commits, and execution status.
- **Analytics:** Track successful and failed workflow runs and review deployment outcomes.
- **Infrastructure Monitoring:** View invocation, error, throttle, and duration metrics for selected Lambda functions.
- **Authentication:** Protect dashboard API access using Amazon Cognito.
- **Webhook Security:** Verify incoming GitHub events using HMAC-SHA256 signatures.
- **Automated Frontend Deployment:** Build and publish the frontend to Amazon S3 and invalidate CloudFront cache through GitHub Actions.
- **Infrastructure as Code:** Provision AWS resources using Terraform.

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

```text
GitHub Actions Workflows
          |
          | Signed workflow events
          v
     API Gateway
          |
          v
   Ingestion Lambda
          |
          v
      DynamoDB
          |
          v
   CloudPulse Dashboard
          ^
          |
     Protected APIs
          |
     Amazon Cognito

Infrastructure Metrics:
CloudWatch --> Metrics Lambda --> Protected API --> Dashboard

Frontend Hosting:
React + Vite --> GitHub Actions --> Amazon S3 --> CloudFront
```

## GitHub Actions Integration

CloudPulse uses two GitHub Actions workflows:

1. **CloudPulse Workflow Integration**
   - Validates essential project structure.
   - Sends workflow execution information to the CloudPulse webhook.
   - Signs event payloads using HMAC-SHA256.

2. **CloudPulse Frontend Deployment**
   - Installs frontend dependencies.
   - Builds the production frontend.
   - Assumes an AWS IAM role through GitHub OIDC.
   - Deploys frontend files to Amazon S3.
   - Invalidates CloudFront cache.
   - Reports the workflow result to CloudPulse.

Both workflows have been tested with successful execution records stored in DynamoDB.

## Current Monitoring Scope

CloudPulse currently collects workflow events from its configured GitHub repository and monitors these selected Lambda functions:

- `cloudpulse-ingest-event`
- `cloudpulse-list-deployments`

The metrics Lambda retrieves CloudWatch statistics for these functions.

CloudPulse is currently a project-owner-controlled prototype. Multi-user repository onboarding and isolated monitoring for separate organizations are not implemented.

## Security

- Cognito JWT authentication for protected dashboard API endpoints.
- HMAC-SHA256 verification for incoming webhook events.
- GitHub Actions authentication through AWS IAM OIDC.
- Scoped IAM permissions for application roles.
- Private S3 bucket with CloudFront Origin Access Control.
- HTTPS redirection through CloudFront.
- API Gateway request throttling.
- Webhook secrets stored in AWS Secrets Manager.

## Repository Structure

```text
cloudpulse/
├── .github/
│   └── workflows/
│       ├── cloudpulse-webhook.yml
│       └── deploy-frontend.yml
├── backend/
│   ├── functions/
│   │   ├── ingest_event/
│   │   ├── list_deployments/
│   │   └── get_metrics/
│   ├── tests/
│   └── build/
├── docs/
│   └── deployment-guide.md
├── frontend/
│   └── src/
└── infra/
    ├── api.tf
    ├── cognito.tf
    ├── github-deploy.tf
    ├── hosting.tf
    ├── iam.tf
    ├── lambda.tf
    ├── main.tf
    └── ...
```

## Documentation

- [Backend Deployment Guide](docs/deployment-guide.md)

The deployment guide explains Lambda packaging, Terraform deployment, testing, security, and current limitations.

## Infrastructure Deployment

AWS infrastructure is managed using Terraform in the `infra/` directory.

The frontend is built using Vite and deployed to Amazon S3. CloudFront cache invalidation is handled by GitHub Actions.

Review Terraform plans before applying infrastructure changes. Refer to the deployment guide for details.

## Future Enhancements

- Amazon SNS failure notifications.
- Multi-user and organization-level monitoring.
- Repository onboarding and configuration.
- Expanded AWS infrastructure monitoring.
- Deployment failure insights and recommendations.

## Project Status

CloudPulse is an implemented AWS project prototype featuring a production-hosted dashboard, authenticated APIs, GitHub Actions workflow integration, automated frontend deployment, and Terraform-managed infrastructure.

The current implementation has been tested with real GitHub Actions executions and verified DynamoDB event storage. Planned enhancements are listed separately above.