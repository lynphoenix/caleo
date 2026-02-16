#!/bin/bash
# Kill processes on ports 3001 and 8085

PORT_3001=$(lsof -ti:3001)
PORT_8085=$(lsof -ti:8085)

if [ ! -z "$PORT_3001" ]; then
  kill -9 $PORT_3001
  echo "Killed process on port 3001: $PORT_3001"
fi

if [ ! -z "$PORT_8085" ]; then
  kill -9 $PORT_8085
  echo "Killed process on port 8085: $PORT_8085"
fi

echo "Ports cleared"
