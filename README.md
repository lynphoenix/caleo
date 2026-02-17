# Caleo - Multi-Device Claude Code Remote Management System

A production-grade system for remotely managing and monitoring Claude Code sessions across multiple devices, with comprehensive automated testing to ensure reliability.

## 🎯 Project Overview

Caleo enables you to:

- **Monitor** Claude Code sessions across multiple devices in real-time
- **Control** Claude Code remotely from a web dashboard
- **Approve/reject** permission prompts from anywhere
- **Stream** live session output and interact remotely
- **Test** comprehensively with 200+ automated test cases

## 🏗️ Architecture

### Frontend (Web App)

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State**: Zustand
- **Real-time**: Socket.io-client
- **Port**: 8085

### Backend (API)

- **Framework**: Fastify with TypeScript
- **Database**: PostgreSQL (production) / SQLite (development)
- **ORM**: Prisma
- **Auth**: JWT
- **Real-time**: Socket.io
- **Cache**: Redis
- **Port**: 3001

### CLI Wrapper

- **Language**: TypeScript (Node.js)
- **Terminal**: node-pty
- **Process Management**: Child processes

### Testing

- **Backend**: Jest + Supertest
- **Frontend**: Vitest + React Testing Library
- **E2E**: Playwright (Chromium, Firefox)
- **Target Coverage**: ≥ 70% overall, ≥ 90% auth

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **npm** 8+ (comes with Node.js)
- **PostgreSQL** (optional, SQLite used by default)
- **Redis** (optional, for caching)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd caleo-v2
   ```

2. **Run setup script**

   ```bash
   ./init.sh
   ```

   This will:
   - Install all dependencies
   - Set up environment files
   - Run database migrations
   - Verify system requirements

3. **Start development servers**

   ```bash
   npm run dev
   ```

   This starts:
   - Backend API on http://localhost:3001
   - Frontend App on http://localhost:8085

4. **Open the web app**
   - Navigate to http://localhost:8085 in your browser

## 📁 Project Structure

```
caleo-v2/
├── packages/
│   ├── backend/          # Fastify backend API
│   │   ├── src/
│   │   │   ├── routes/   # API endpoints
│   │   │   ├── services/ # Business logic
│   │   │   ├── models/   # Database models
│   │   │   └── __tests__/# Backend tests
│   │   └── prisma/       # Database schema
│   ├── app/              # React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── hooks/
│   │   │   ├── stores/   # Zustand stores
│   │   │   └── __tests__/# Frontend tests
│   │   └── public/
│   └── cli/              # CLI wrapper
│       ├── src/
│       └── bin/
├── e2e/                  # Playwright E2E tests
├── feature_list.json     # Complete feature test suite (200+ tests)
├── init.sh              # Development setup script
└── package.json         # Workspace root
```

## 🧪 Testing

Caleo has comprehensive test coverage with 200+ test cases defined in `feature_list.json`.

### Run All Tests

```bash
npm test
```

### Run Specific Test Suites

```bash
npm run test:backend   # Backend unit + integration tests
npm run test:frontend  # Frontend component tests
npm run test:e2e       # End-to-end tests
```

### Check Test Coverage

```bash
npm run test:coverage
```

### Test Requirements

- Overall coverage: ≥ 70%
- Authentication: ≥ 90%
- Real-time communication: ≥ 80%
- Permission system: ≥ 90%

## 🔧 Development Commands

### Start Development Servers

```bash
npm run dev              # All services
npm run dev:backend      # Backend only (port 3001)
npm run dev:frontend     # Frontend only (port 8085)
npm run dev:cli          # CLI wrapper only
```

### Build Production

```bash
npm run build            # Build all packages
npm run build:backend    # Backend only
npm run build:frontend   # Frontend only
```

### Code Quality

```bash
npm run lint             # Lint all packages
npm run format           # Format all code with Prettier
npm run type-check       # TypeScript type checking
```

### Database

```bash
npm run db:migrate       # Run database migrations
npm run db:generate      # Generate Prisma client
npm run db:studio        # Open Prisma Studio
npm run db:seed          # Seed database with test data
```

## 📋 Feature Tracking

The project uses `feature_list.json` to track implementation progress:

```json
{
  "category": "functional",
  "description": "Brief description of feature",
  "steps": ["Step 1: Action to take", "Step 2: Verification step"],
  "passes": false
}
```

- ✅ `"passes": true` - Feature implemented and tested
- ❌ `"passes": false` - Feature not yet complete

**CRITICAL**: Features can ONLY be marked as passing. Never remove or edit features.

## 🎯 P0 Features (MVP)

1. **Device Auto-Registration** - Devices automatically register when running CLI
2. **Session Management** - Create and manage Claude Code sessions per device
3. **Real-time Message Streaming** - Messages stream from CLI to web app in real-time
4. **Permission Handling** - Approve/reject Claude Code permission prompts remotely
5. **Multi-device Support** - Manage multiple devices from single dashboard
6. **WebSocket Communication** - Socket.io for real-time bidirectional updates

## 🔐 Configuration

### Backend (`packages/backend/.env`)

```bash
PORT=3001
DATABASE_URL="postgresql://user:password@localhost:5432/caleo"
# or for SQLite: "file:./dev.db"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
CORS_ORIGIN="http://localhost:8085"
```

### Frontend (`packages/app/.env`)

```bash
VITE_API_URL=http://localhost:3001
VITE_WS_URL=http://localhost:3001
```

## 🐛 Troubleshooting

### Backend won't start

- Check PORT is 3001 in `packages/backend/.env`
- Verify database connection string
- Ensure PostgreSQL/SQLite is accessible

### Frontend can't connect to backend

- Verify `VITE_API_URL` is `http://localhost:3001`
- Check CORS settings in backend
- Ensure backend is running

### Socket.io connection issues

- Verify `VITE_WS_URL` matches backend port
- Check firewall settings
- Ensure Socket.io server started correctly

### Tests failing

- Run `npm run test:coverage` to see what's missing
- Check `feature_list.json` for expected behavior
- Verify test database is clean

## 📚 Documentation

- [Backend API Documentation](packages/backend/README.md)
- [Frontend Component Guide](packages/app/README.md)
- [CLI Wrapper Usage](packages/cli/README.md)
- [Testing Strategy](docs/testing.md)

## 🤝 Contributing

1. Check `feature_list.json` for remaining features
2. Implement feature following test specifications
3. Run tests: `npm test`
4. Update feature to `"passes": true` when complete
5. Commit changes

## 📝 Development Workflow

This project is designed for autonomous agent development:

1. **Initializer Agent** (Session 1): Sets up project structure, creates feature_list.json
2. **Implementation Agents** (Sessions 2-N): Implement features one by one
3. **Each agent**:
   - Reads `feature_list.json`
   - Implements next feature with `"passes": false`
   - Tests thoroughly
   - Marks feature as `"passes": true`
   - Commits progress
   - Creates `claude-progress.txt` before session ends

## 📄 License

[MIT License](LICENSE)

## 🙏 Acknowledgments

Built with Claude Code's autonomous development capabilities.

---

**Status**: 🏗️ Under Active Development

Last updated: 2026-02-16
