#!/usr/bin/env bash
# Start DynamoDB Local in Docker (idempotent). Used by `pnpm dev` and `pnpm dev:services`.
set -euo pipefail

NAME=warmshift-ddb-local
if [ "$(docker inspect -f '{{.State.Running}}' "$NAME" 2>/dev/null || echo false)" = "true" ]; then
  echo "DynamoDB Local already running ($NAME)"
else
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  # -sharedDb: one shared database regardless of the region/access key the
  # caller signs with (SAM containers may default to a different region).
  docker run -d --name "$NAME" -p 8000:8000 amazon/dynamodb-local \
    -jar DynamoDBLocal.jar -inMemory -sharedDb >/dev/null
  echo "Started DynamoDB Local ($NAME) on http://localhost:8000"
fi

for i in $(seq 1 30); do
  # DynamoDB Local answers (with an auth error) once it is accepting requests.
  if curl -s --max-time 2 http://localhost:8000/ >/dev/null 2>&1; then
    echo "DynamoDB Local is responding on port 8000"
    exit 0
  fi
  sleep 1
done
echo "DynamoDB Local did not respond in time" >&2
exit 1
