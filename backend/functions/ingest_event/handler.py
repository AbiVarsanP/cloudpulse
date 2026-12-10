
import base64
import hashlib
import hmac
import json
import logging
import os
from datetime import datetime, timezone

import boto3


logger = logging.getLogger()
logger.setLevel(logging.INFO)

_webhook_secret = None


def response(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json"
        },
        "body": json.dumps(body)
    }


def get_webhook_secret():
    global _webhook_secret

    if _webhook_secret is not None:
        return _webhook_secret

    secret_arn = os.environ.get("GITHUB_WEBHOOK_SECRET_ARN")

    if not secret_arn:
        raise ValueError("Webhook secret ARN is not configured")

    client = boto3.client("secretsmanager")
    result = client.get_secret_value(SecretId=secret_arn)

    _webhook_secret = result.get("SecretString")

    if not _webhook_secret:
        raise ValueError("Webhook secret value is empty")

    return _webhook_secret


def verify_signature(secret, body, signature):
    if not signature or not signature.startswith("sha256="):
        return False

    expected_signature = "sha256=" + hmac.new(
        secret.encode("utf-8"),
        body,
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(expected_signature, signature)


def lambda_handler(event, context):
    try:
        secret = get_webhook_secret()
    except Exception:
        logger.exception("Unable to retrieve GitHub webhook secret")
        return response(500, {
            "message": "Unable to retrieve webhook secret"
        })

    headers = {
        key.lower(): value
        for key, value in (event.get("headers") or {}).items()
    }

    signature = headers.get("x-hub-signature-256")
    github_event = headers.get("x-github-event")

    if github_event != "workflow_run":
        return response(400, {
            "message": "Unsupported GitHub event"
        })

    body = event.get("body") or ""

    try:
        if event.get("isBase64Encoded", False):
            body = base64.b64decode(body, validate=True)
        elif isinstance(body, str):
            body = body.encode("utf-8")
    except (ValueError, TypeError):
        return response(400, {
            "message": "Invalid request body encoding"
        })

    if not verify_signature(secret, body, signature):
        return response(401, {
            "message": "Invalid webhook signature"
        })

    try:
        payload = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return response(400, {
            "message": "Invalid JSON payload"
        })

    if payload.get("action") != "completed":
        return response(202, {
            "message": "Workflow event ignored",
            "accepted": False
        })

    workflow = payload.get("workflow_run", {})
    repository = payload.get("repository", {})

    repository_name = repository.get("full_name")
    run_id = workflow.get("id")

    if not repository_name or run_id is None:
        return response(400, {
            "message": "Missing repository name or workflow run ID"
        })

    deployment_id = f"{repository_name}#{run_id}"

    deployment = {
        "deployment_id": deployment_id,
        "repository": repository_name,
        "workflow": workflow.get("name"),
        "branch": workflow.get("head_branch"),
        "commit": workflow.get("head_sha"),
        "status": workflow.get("status"),
        "conclusion": workflow.get("conclusion"),
        "run_id": run_id,
        "run_number": workflow.get("run_number"),
        "html_url": workflow.get("html_url"),
        "received_at": datetime.now(timezone.utc).isoformat()
    }

    table_name = os.environ.get("DEPLOYMENTS_TABLE_NAME")

    if not table_name:
        return response(500, {
            "message": "DynamoDB table name is not configured"
        })

    try:
        table = boto3.resource("dynamodb").Table(table_name)
        table.put_item(Item=deployment)

    except Exception:
        logger.exception("Failed to save deployment to DynamoDB")
        return response(500, {
            "message": "Failed to save deployment"
        })

    return response(202, {
        "message": "Workflow event received and saved successfully",
        "accepted": True,
        "deployment": deployment
    })
