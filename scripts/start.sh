#!/usr/bin/env bash
# Start both the API server and the Next.js dashboard
set -e

echo "🌀 Starting Storm Estimator..."

# Start API in background
echo "Starting API server on port 8000..."
cd "$(dirname "$0")/.."
python -m storm_estimator.api.app &
API_PID=$!
echo "API PID: $API_PID"

# Wait for API to be ready
sleep 3

# Start dashboard
echo "Starting dashboard on port 3000..."
cd dashboard
pnpm dev &
DASH_PID=$!
echo "Dashboard PID: $DASH_PID"

echo ""
echo "✅ Services running:"
echo "   API:       http://localhost:8000"
echo "   API Docs:  http://localhost:8000/docs"
echo "   Dashboard: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services."

trap "kill $API_PID $DASH_PID 2>/dev/null; exit" INT TERM
wait

