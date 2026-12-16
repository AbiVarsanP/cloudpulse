# CloudPulse Backend Deployment Guide

## 1. Overview

CloudPulse uses three AWS Lambda functions written in Python 3.12. Terraform manages their infrastructure and deployment.

| Lambda Function | Source File | Responsibility |
|---|---|---|
| `cloudpulse-ingest-event` | `backend/functions/ingest_event/handler.py` | Validates signed GitHub Actions events and stores deployment records in DynamoDB. |
| `cloudpulse-list-deployments` | `backend/functions/list_deployments/handler.py` | Retrieves deployment history and summary information. |
| `cloudpulse-get-metrics` | `backend/functions/get_metrics/handler.py` | Retrieves selected Lambda metrics from CloudWatch. |

## 2. Prerequisites

- Python 3.12
- AWS CLI configured with an authorized AWS account
- Terraform installed
- Git
- An AWS account with permissions to manage the required resources

## 3. Lambda Package Structure

Each Lambda ZIP file contains its handler at the archive root.

```text
backend/
├── functions/
│   ├── ingest_event/
│   │   └── handler.py
│   ├── list_deployments/
│   │   └── handler.py
│   └── get_metrics/
│       └── handler.py
└── build/
    ├── ingest_event.zip
    ├── list_deployments.zip
    └── get_metrics.zip
```

## 4. Rebuild Lambda Packages

Run the following commands from the project root in PowerShell:

```powershell
New-Item -ItemType Directory -Force .\backend\build | Out-Null

Compress-Archive -Path .\backend\functions\ingest_event\handler.py -DestinationPath .\backend\build\ingest_event.zip -Force

Compress-Archive -Path .\backend\functions\list_deployments\handler.py -DestinationPath .\backend\build\list_deployments.zip -Force

Compress-Archive -Path .\backend\functions\get_metrics\handler.py -DestinationPath .\backend\build\get_metrics.zip -Force
```

Each archive must contain `handler.py` at its root because Terraform configures the Lambda handler as `handler.lambda_handler`.

The current packages contain application code only. They rely on Boto3 provided by the AWS Lambda Python runtime.

## 5. Terraform Deployment

The Terraform configuration is located in the `infra/` directory.

After rebuilding the packages:

```powershell
terraform -chdir=infra fmt -check
terraform -chdir=infra validate
terraform -chdir=infra plan
```

Review the plan carefully before applying changes.

Only run `terraform apply` when deployment or infrastructure changes are intentionally required and approved.

Terraform manages the Lambda functions and their supporting AWS infrastructure, including IAM permissions, API Gateway, DynamoDB, Cognito, Secrets Manager and frontend hosting resources.

## 6. Testing

Run backend unit tests from the project root:

```powershell
python -m pytest .\backend\tests\test_ingest_event.py -v
```

The integration test in `backend/tests/test_lambda_integration.py` exercises the live webhook and DynamoDB integration. Run it only when the required AWS configuration is available.

## 7. Security Considerations

- Never commit AWS credentials, webhook secrets, environment files or Terraform state.
- Keep the GitHub webhook secret in AWS Secrets Manager.
- Validate webhook signatures using HMAC-SHA256.
- Restrict IAM permissions to the resources required by each Lambda.
- Protect dashboard API routes with Cognito JWT authorization.
- Review Terraform plans before modifying production infrastructure.

## 8. Monitoring Scope

The current metrics Lambda retrieves CloudWatch metrics for the selected CloudPulse ingestion and deployment-list Lambda functions. It is not a general-purpose AWS monitoring service.

## 9. Current Limitations

- The current deployment packages include only the handler source files.
- The deployment-list function uses DynamoDB Scan, which is suitable for the current small project but may need redesign as data volume grows.
- Multi-user data isolation and broader resource onboarding are not implemented.
- SNS notifications remain a planned enhancement.