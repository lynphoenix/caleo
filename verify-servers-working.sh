#!/bin/bash
# Quick verification script to confirm servers are working after restart

echo "🔍 Verifying Caleo servers are working..."
echo ""

# Check backend
echo "Testing backend (port 3001)..."
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/health 2>/dev/null)
if [ "$BACKEND_STATUS" = "200" ]; then
    echo "✅ Backend is responding (HTTP $BACKEND_STATUS)"
else
    echo "❌ Backend is NOT responding (HTTP $BACKEND_STATUS)"
    exit 1
fi

# Check frontend
echo "Testing frontend (port 8085)..."
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8085/ 2>/dev/null)
if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "✅ Frontend is responding (HTTP $FRONTEND_STATUS)"
else
    echo "❌ Frontend is NOT responding (HTTP $FRONTEND_STATUS)"
    exit 1
fi

echo ""
echo "🎉 All servers are working! Ready for next agent session."
echo ""
echo "Next steps:"
echo "  1. Start a new agent session"
echo "  2. Agent will verify core features"
echo "  3. Agent will implement Features 66-67 (Database Transactions)"
