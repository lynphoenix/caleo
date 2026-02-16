#!/bin/bash

# Caleo - Development Environment Setup Script
# This script initializes the development environment for the Caleo project

set -e  # Exit on error

echo "🚀 Caleo Development Environment Setup"
echo "======================================="
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version must be 18 or higher (current: $(node -v))${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node -v) detected${NC}"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm $(npm -v) detected${NC}"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Dependencies installed successfully${NC}"
else
    echo -e "${RED}❌ Failed to install dependencies${NC}"
    exit 1
fi

echo ""

# Setup environment files
echo "⚙️  Setting up environment files..."

# Backend .env
if [ ! -f packages/backend/.env ]; then
    if [ -f packages/backend/.env.example ]; then
        cp packages/backend/.env.example packages/backend/.env
        echo -e "${GREEN}✓ Created packages/backend/.env${NC}"
    else
        echo -e "${YELLOW}⚠️  packages/backend/.env.example not found, skipping${NC}"
    fi
else
    echo -e "${GREEN}✓ packages/backend/.env already exists${NC}"
fi

# Frontend .env
if [ ! -f packages/app/.env ]; then
    if [ -f packages/app/.env.example ]; then
        cp packages/app/.env.example packages/app/.env
        echo -e "${GREEN}✓ Created packages/app/.env${NC}"
    else
        echo -e "${YELLOW}⚠️  packages/app/.env.example not found, skipping${NC}"
    fi
else
    echo -e "${GREEN}✓ packages/app/.env already exists${NC}"
fi

echo ""

# Check for PostgreSQL
echo "🔍 Checking for PostgreSQL..."
if command -v psql &> /dev/null; then
    echo -e "${GREEN}✓ PostgreSQL detected${NC}"
    echo -e "${YELLOW}ℹ️  Make sure PostgreSQL is running and connection details are in packages/backend/.env${NC}"
else
    echo -e "${YELLOW}⚠️  PostgreSQL not detected${NC}"
    echo "   Using SQLite for development (configured in packages/backend/.env)"
fi

echo ""

# Check for Redis
echo "🔍 Checking for Redis..."
if command -v redis-cli &> /dev/null; then
    # Try to ping Redis
    if redis-cli ping > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Redis is running${NC}"
    else
        echo -e "${YELLOW}⚠️  Redis is installed but not running${NC}"
        echo "   Start Redis with: redis-server"
    fi
else
    echo -e "${YELLOW}⚠️  Redis not detected${NC}"
    echo "   Install Redis for caching support"
    echo "   macOS: brew install redis"
    echo "   Ubuntu: sudo apt-get install redis-server"
fi

echo ""

# Run database migrations if Prisma is available
if [ -f packages/backend/prisma/schema.prisma ]; then
    echo "🗄️  Setting up database..."
    cd packages/backend
    npx prisma generate
    npx prisma migrate dev --name init || echo -e "${YELLOW}⚠️  Database migration skipped or failed${NC}"
    cd ../..
    echo -e "${GREEN}✓ Database setup complete${NC}"
fi

echo ""
echo "======================================="
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "🚀 To start the development servers:"
echo ""
echo "   Option 1 - Start all services:"
echo "   ${GREEN}npm run dev${NC}"
echo ""
echo "   Option 2 - Start services individually:"
echo "   ${GREEN}npm run dev:backend${NC}  # Backend API (http://localhost:3001)"
echo "   ${GREEN}npm run dev:frontend${NC} # Frontend App (http://localhost:8085)"
echo "   ${GREEN}npm run dev:cli${NC}      # CLI Wrapper"
echo ""
echo "📋 Other useful commands:"
echo "   ${GREEN}npm test${NC}              # Run all tests"
echo "   ${GREEN}npm run test:backend${NC}  # Backend tests only"
echo "   ${GREEN}npm run test:frontend${NC} # Frontend tests only"
echo "   ${GREEN}npm run test:e2e${NC}      # E2E tests"
echo "   ${GREEN}npm run build${NC}         # Build all packages"
echo "   ${GREEN}npm run lint${NC}          # Lint all code"
echo ""
echo "📚 Access the application:"
echo "   Frontend: ${GREEN}http://localhost:8085${NC}"
echo "   Backend API: ${GREEN}http://localhost:3001${NC}"
echo "   API Docs: ${GREEN}http://localhost:3001/docs${NC} (if Swagger enabled)"
echo ""
echo "Happy coding! 🎉"
