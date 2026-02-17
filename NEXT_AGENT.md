# Quick Start for Next Agent

## What's Been Done ✅

The Caleo project foundation is complete with:

- ✅ 200 test cases in `feature_list.json`
- ✅ Complete monorepo structure (backend, frontend, CLI)
- ✅ All configuration files (TypeScript, testing, linting)
- ✅ Prisma database schema
- ✅ Basic server and frontend scaffolding
- ✅ Automated setup script (`init.sh`)

## First Steps

1. **Install dependencies**:

   ```bash
   ./init.sh
   ```

   Or manually:

   ```bash
   npm install
   ```

2. **Start development servers**:

   ```bash
   npm run dev
   ```

   This starts:
   - Backend: http://localhost:3001
   - Frontend: http://localhost:8085

3. **Verify setup**:
   - Open http://localhost:8085 in browser
   - Should see "Backend API: ok" status

## What To Implement Next

Start with **Feature 1** in `feature_list.json`:

### Priority Order:

1. Configuration validation tests (Features 1-5) - CRITICAL
2. Device registration API (Features 9-20)
3. Session management API (Features 21-30)
4. Message streaming (Features 31-38)
5. Permission handling (Features 39-46)

### Implementation Pattern:

For each feature:

```bash
# 1. Read the feature from feature_list.json
# 2. Create test file (TDD approach)
# 3. Implement the feature
# 4. Run tests
# 5. Mark feature as "passes": true in feature_list.json
# 6. Commit
```

### Example - Feature 1:

```typescript
// packages/backend/src/__tests__/config-validation.test.ts
import config from '../config';

describe('Backend Configuration', () => {
  test('backend port is 3001', () => {
    expect(config.PORT).toBe(3001);
  });
});
```

## Important Rules

1. **NEVER remove features** from feature_list.json
2. **ONLY mark as passing** when tests actually pass
3. **Commit frequently** after each completed feature
4. **Follow TDD** - write tests first
5. **Update claude-progress.txt** at end of session

## File Structure

```
caleo-v2/
├── feature_list.json         ← Your roadmap (200 features)
├── init.sh                   ← Setup script
├── README.md                 ← Full documentation
├── claude-progress.txt       ← Session 1 summary
├── packages/
│   ├── backend/              ← Fastify API (port 3001)
│   ├── app/                  ← React frontend (port 8085)
│   └── cli/                  ← CLI wrapper (to implement)
└── e2e/                      ← Playwright E2E tests

```

## Helpful Commands

```bash
npm run dev              # Start all servers
npm run dev:backend      # Backend only
npm run dev:frontend     # Frontend only

npm test                 # All tests
npm run test:backend     # Backend tests only
npm run test:frontend    # Frontend tests only
npm run test:e2e         # E2E tests

npm run build            # Build all packages
npm run lint             # Lint code
```

## Key Files to Know

- **feature_list.json** - 200 test cases, your implementation guide
- **app_spec.txt** - Full technical specification
- **packages/backend/prisma/schema.prisma** - Database schema
- **packages/backend/.env.example** - Environment configuration
- **packages/app/.env.example** - Frontend configuration

## Current Status

- **Features Complete**: 0 / 200
- **Foundation**: ✅ Complete
- **Ready for**: Feature implementation
- **Git Status**: ⚠️ Not committed yet (permissions issue)

Good luck! Start with Feature 1 and follow TDD. 🚀
