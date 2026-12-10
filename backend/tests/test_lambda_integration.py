
import boto3
import hashlib
import hmac
import json
import urllib.request
from urllib.error import HTTPError

REGION = "us-east-1"
ENDPOINT = "https://xuqkbpuiqj.execute-api.us-east-1.amazonaws.com/webhook"

secrets_client = boto3.client("secretsmanager", region_name=REGION)
dynamodb = boto3.resource("dynamodb", region_name=REGION)

secret = secrets_client.get_secret_value(
    SecretId="cloudpulse/github-webhook-secret"
)["SecretString"]

payload = {
    "action": "completed",
    "workflow_run": {
        "id": 987654322,
        "name": "CloudPulse API Integration Test",
        "head_branch": "main",
        "head_sha": "abc123def456",
        "status": "completed",
        "conclusion": "success",
        "run_number": 2,
        "html_url": "https://github.com/example/cloudpulse/actions/runs/987654322"
    },
    "repository": {
        "full_name": "example/cloudpulse"
    }
}

body = json.dumps(payload, separators=(",", ":")).encode("utf-8")

signature = "sha256=" + hmac.new(
    secret.encode("utf-8"),
    body,
    hashlib.sha256
).hexdigest()

request = urllib.request.Request(
    ENDPOINT,
    data=body,
    headers={
        "Content-Type": "application/json",
        "X-GitHub-Event": "workflow_run",
        "X-Hub-Signature-256": signature
    },
    method="POST"
)

try:
    with urllib.request.urlopen(request, timeout=30) as response:
        status_code = response.status
        response_body = response.read().decode("utf-8")
except HTTPError as error:
    status_code = error.code
    response_body = error.read().decode("utf-8")

print("API Gateway HTTP status:", status_code)
print("API response:", response_body)

table = dynamodb.Table("CloudPulseDeployments")
record = table.get_item(
    Key={"deployment_id": "example/cloudpulse#987654322"}
).get("Item")

if status_code == 202 and record:
    print("\nSUCCESS: HTTPS webhook processed successfully.")
    print("Repository:", record["repository"])
    print("Workflow:", record["workflow"])
    print("Conclusion:", record["conclusion"])
else:
    print("\nERROR: HTTPS webhook integration test failed.")
