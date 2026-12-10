
import base64
import hashlib
import hmac
import json
from unittest.mock import Mock

import pytest

import sys
from pathlib import Path

HANDLER_DIR = Path(__file__).resolve().parents[1] / "functions" / "ingest_event"
sys.path.insert(0, str(HANDLER_DIR))

import handler


SECRET = "test-webhook-secret"


@pytest.fixture(autouse=True)
def reset_secret_cache(monkeypatch):
    handler._webhook_secret = None
    monkeypatch.setenv("GITHUB_WEBHOOK_SECRET_ARN", "test-secret-arn")
    monkeypatch.setenv("DEPLOYMENTS_TABLE_NAME", "CloudPulseDeployments")
    yield
    handler._webhook_secret = None


@pytest.fixture
def mock_secrets_manager(monkeypatch):
    client = Mock()
    client.get_secret_value.return_value = {"SecretString": SECRET}
    monkeypatch.setattr(handler.boto3, "client", Mock(return_value=client))
    return client


@pytest.fixture
def mock_dynamodb(monkeypatch):
    table = Mock()
    resource = Mock()
    resource.Table.return_value = table
    monkeypatch.setattr(handler.boto3, "resource", Mock(return_value=resource))
    return table


@pytest.fixture
def payload():
    return {
        "action": "completed",
        "workflow_run": {
            "id": 12345,
            "name": "CloudPulse CI",
            "head_branch": "main",
            "head_sha": "abc123",
            "status": "completed",
            "conclusion": "success",
            "run_number": 7,
            "html_url": "https://github.com/example/repo/actions/runs/12345",
        },
        "repository": {"full_name": "example/repo"},
    }


def make_event(payload, secret=SECRET, event_name="workflow_run"):
    body = json.dumps(payload).encode("utf-8")
    signature = "sha256=" + hmac.new(
        secret.encode("utf-8"), body, hashlib.sha256
    ).hexdigest()

    return {
        "headers": {
            "x-hub-signature-256": signature,
            "x-github-event": event_name,
        },
        "body": body.decode("utf-8"),
        "isBase64Encoded": False,
    }


def test_valid_workflow_event_is_saved(
    payload, mock_secrets_manager, mock_dynamodb
):
    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 202
    body = json.loads(result["body"])
    assert body["accepted"] is True
    assert body["deployment"]["deployment_id"] == "example/repo#12345"

    mock_secrets_manager.get_secret_value.assert_called_once_with(
        SecretId="test-secret-arn"
    )
    mock_dynamodb.put_item.assert_called_once()


def test_invalid_signature_is_rejected(
    payload, mock_secrets_manager, mock_dynamodb
):
    event = make_event(payload, secret="wrong-secret")

    result = handler.lambda_handler(event, None)

    assert result["statusCode"] == 401
    mock_dynamodb.put_item.assert_not_called()


def test_unsupported_event_is_rejected(
    payload, mock_secrets_manager, mock_dynamodb
):
    event = make_event(payload, event_name="push")

    result = handler.lambda_handler(event, None)

    assert result["statusCode"] == 400
    mock_dynamodb.put_item.assert_not_called()


def test_invalid_json_is_rejected(
    mock_secrets_manager, mock_dynamodb
):
    body = b"not-valid-json"
    signature = "sha256=" + hmac.new(
        SECRET.encode(), body, hashlib.sha256
    ).hexdigest()

    event = {
        "headers": {
            "x-hub-signature-256": signature,
            "x-github-event": "workflow_run",
        },
        "body": body.decode(),
    }

    result = handler.lambda_handler(event, None)

    assert result["statusCode"] == 400
    mock_dynamodb.put_item.assert_not_called()


def test_missing_secret_arn_returns_server_error(
    monkeypatch, mock_dynamodb
):
    monkeypatch.delenv("GITHUB_WEBHOOK_SECRET_ARN")

    result = handler.lambda_handler(make_event({"action": "completed"}), None)

    assert result["statusCode"] == 500
    mock_dynamodb.put_item.assert_not_called()


def test_secrets_manager_failure_returns_server_error(
    monkeypatch, mock_dynamodb
):
    client = Mock()
    client.get_secret_value.side_effect = Exception("Secrets Manager error")
    monkeypatch.setattr(handler.boto3, "client", Mock(return_value=client))

    result = handler.lambda_handler(make_event({"action": "completed"}), None)

    assert result["statusCode"] == 500
    mock_dynamodb.put_item.assert_not_called()


def test_non_completed_workflow_is_ignored(
    payload, mock_secrets_manager, mock_dynamodb
):
    payload["action"] = "requested"

    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 202
    assert json.loads(result["body"])["accepted"] is False
    mock_dynamodb.put_item.assert_not_called()


def test_base64_encoded_event_is_accepted(
    payload, mock_secrets_manager, mock_dynamodb
):
    event = make_event(payload)
    raw_body = event["body"].encode("utf-8")
    event["body"] = base64.b64encode(raw_body).decode("utf-8")
    event["isBase64Encoded"] = True

    result = handler.lambda_handler(event, None)

    assert result["statusCode"] == 202
    mock_dynamodb.put_item.assert_called_once()


def test_missing_signature_is_rejected(
    payload, mock_secrets_manager, mock_dynamodb
):
    event = make_event(payload)
    del event["headers"]["x-hub-signature-256"]

    result = handler.lambda_handler(event, None)

    assert result["statusCode"] == 401
    mock_dynamodb.put_item.assert_not_called()


def test_missing_table_name_returns_server_error(
    payload, monkeypatch, mock_secrets_manager, mock_dynamodb
):
    monkeypatch.delenv("DEPLOYMENTS_TABLE_NAME")

    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 500
    mock_dynamodb.put_item.assert_not_called()


def test_dynamodb_failure_returns_server_error(
    payload, mock_secrets_manager, mock_dynamodb
):
    mock_dynamodb.put_item.side_effect = Exception("DynamoDB error")

    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 500


def test_missing_repository_name_is_rejected(
    payload, mock_secrets_manager, mock_dynamodb
):
    payload["repository"] = {}

    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 400
    mock_dynamodb.put_item.assert_not_called()


def test_missing_workflow_run_id_is_rejected(
    payload, mock_secrets_manager, mock_dynamodb
):
    del payload["workflow_run"]["id"]

    result = handler.lambda_handler(make_event(payload), None)

    assert result["statusCode"] == 400
    mock_dynamodb.put_item.assert_not_called()


def test_secret_is_cached_between_invocations(
    payload, mock_secrets_manager, mock_dynamodb
):
    handler.lambda_handler(make_event(payload), None)
    handler.lambda_handler(make_event(payload), None)

    mock_secrets_manager.get_secret_value.assert_called_once()
