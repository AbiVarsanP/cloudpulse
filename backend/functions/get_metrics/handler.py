import traceback
import json
import os
from datetime import datetime, timedelta, timezone

import boto3


cloudwatch = boto3.client("cloudwatch")

FUNCTION_NAMES = [
    "cloudpulse-ingest-event",
    "cloudpulse-list-deployments",
]



def get_metric(function_name, metric_name, statistic):
    end_time = datetime.now(timezone.utc)
    start_time = end_time - timedelta(hours=24)

    response = cloudwatch.get_metric_statistics(
        Namespace="AWS/Lambda",
        MetricName=metric_name,
        Dimensions=[
            {
                "Name": "FunctionName",
                "Value": function_name,
            }
        ],
        StartTime=start_time,
        EndTime=end_time,
        Period=3600,
        Statistics=[statistic],
    )

    datapoints = response.get("Datapoints", [])

    if not datapoints:
        return 0 if statistic == "Sum" else None

    if statistic == "Sum":
        return sum(point["Sum"] for point in datapoints)

    if statistic == "Average":
        sample_count = sum(
            point.get("SampleCount", 0) for point in datapoints
        )

        if sample_count:
            weighted_total = sum(
                point["Average"] * point.get("SampleCount", 0)
                for point in datapoints
            )
            return round(weighted_total / sample_count, 2)

    return None


def lambda_handler(event, context):
    try:
        metrics = []

        for function_name in FUNCTION_NAMES:
            metrics.append({
                "function_name": function_name,
                "invocations": get_metric(
                    function_name, "Invocations", "Sum"
                ),
                "errors": get_metric(
                    function_name, "Errors", "Sum"
                ),
                "throttles": get_metric(
                    function_name, "Throttles", "Sum"
                ),
                "average_duration_ms": get_metric(
                    function_name, "Duration", "Average"
                ),
            })

        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
            },
            "body": json.dumps({
                "period_hours": 24,
                "metrics": metrics,
            }),
        }

    except Exception:
        print("Error retrieving CloudWatch metrics:")
        traceback.print_exc()

        return {
            "statusCode": 500,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
            },
            "body": json.dumps({
                "message": "Unable to retrieve CloudWatch metrics."
            }),
        }
