#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .env ]]; then set -a; source .env; set +a; fi
: "${JWT_SECRET:?루트 .env에 32바이트 이상의 JWT_SECRET을 설정하세요.}"
if [[ ! -d frontend/node_modules ]]; then npm ci --prefix frontend; fi
(cd backend && env -u DEBUG ./mvnw spring-boot:run) &
backend_pid=$!
(cd frontend && npm run dev -- --host 127.0.0.1) &
frontend_pid=$!
cleanup() { kill "$backend_pid" "$frontend_pid" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
wait
