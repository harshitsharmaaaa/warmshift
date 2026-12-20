#!/usr/bin/env bash
# Genuine execution against the running local stack (recorded with asciinema).
set -u
cd /Users/harshit/Developer/personal/warmshift
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock
export AWS_REGION=ap-south-1 AWS_EC2_METADATA_DISABLED=true
export AWS_ACCESS_KEY_ID=dummy AWS_SECRET_ACCESS_KEY=dummy AWS_PAGER=""

clear
echo '$ curl -s http://localhost:3000/health'
echo "== SAM local API -> Lambda health handler =="
curl -s http://localhost:3000/health | python3 -m json.tool
sleep 2

echo
echo '$ aws dynamodb list-tables --endpoint-url http://localhost:8000'
echo "== DynamoDB Local tables =="
aws dynamodb list-tables --endpoint-url http://localhost:8000 --region ap-south-1
sleep 2

echo
echo '$ sam local invoke HealthFunction'
echo "== Live Lambda invocation via SAM local =="
sam local invoke HealthFunction 2>/dev/null | tail -1
sleep 2

echo
echo '$ aws dynamodb scan --table-name WarmShiftShifts (application data)'
echo "== Seeded shift stored in DynamoDB Local =="
aws dynamodb scan --table-name WarmShiftShifts --endpoint-url http://localhost:8000 \
  --region ap-south-1 --query 'Items[0].[workerId.S, occupation.S, buddyName.S, status.S]' --output text
sleep 1
echo "== In-app buddy-escalation notification stored =="
aws dynamodb scan --table-name WarmShiftNotifications --endpoint-url http://localhost:8000 \
  --region ap-south-1 --query 'Items[0].title.S' --output text
sleep 3
