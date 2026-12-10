import json
import os
from decimal import Decimal

import boto3
from boto3.dynamodb.conditions import Key


dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ["DEPLOYMENTS_TABLE_NAME"])


def decimal_to_number(value):
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    raise TypeError(f"Unsupported JSON value: {type(value).__name__}")


def lambda_handler(event, context):
    try:
        response = table.scan(
            Limit=100
        )

        items = response.get("Items", [])

        while response.get("LastEvaluatedKey"):
            response = table.scan(
                ExclusiveStartKey=response["LastEvaluatedKey"],
                Limit=100
            )
            items.extend(response.get("Items", []))

        items.sort(
            key=lambda item: item.get("received_at", ""),
            reverse=True
        )

        total = len(items)
        successful = sum(
            1 for item in items
            if item.get("conclusion") == "success"
        )
        failed = sum(
            1 for item in items
            if item.get("conclusion") == "failure"
        )

        recent_deployments = items[:20]

        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET,OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type"
            },
            "body": json.dumps({
                "summary": {
                    "total_deployments": total,
                    "successful_deployments": successful,
                    "failed_deployments": failed
                },
                "deployments": recent_deployments
            }, default=decimal_to_number)
        }

    except Exception:
        print("Error retrieving deployment records.")
        return {
            "statusCode": 500,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            "body": json.dumps({
                "message": "Unable to retrieve deployment records."
            })
        }
