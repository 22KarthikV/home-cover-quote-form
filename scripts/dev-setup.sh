#!/usr/bin/env bash
# Starts what local development needs. Safe to run again at the start of every session.
set -euo pipefail
cd "$(dirname "$0")/.."

npm install

# The local API reads its settings from .env. Keep the file if it is already there.
[ -f .env ] || cp .env.example .env

# Start Docker if it is not running.
if ! docker info >/dev/null 2>&1; then
  (dockerd >/tmp/dockerd.log 2>&1 &)
  for _ in $(seq 30); do
    docker info >/dev/null 2>&1 && break
    sleep 1
  done
  docker info >/dev/null || { echo "Docker did not start. See /tmp/dockerd.log"; exit 1; }
fi

# Start DynamoDB Local on port 8000. It keeps data in memory only.
docker start home-cover-dynamodb >/dev/null 2>&1 ||
  docker run -d --name home-cover-dynamodb -p 8000:8000 amazon/dynamodb-local >/dev/null

echo "DynamoDB Local is running on http://localhost:8000"
npm run create-table
