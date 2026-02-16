#!/bin/bash
cd packages/backend
echo "Starting backend from: $(pwd)"
echo "Node version: $(node --version)"
npx tsx src/index.ts
