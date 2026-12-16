#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd backend && env -u DEBUG ./mvnw test)
npm ci --prefix frontend
npm run build --prefix frontend
if [[ "${RUN_E2E:-false}" == "true" ]]; then npm run test:e2e --prefix frontend; fi
