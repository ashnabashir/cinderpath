# Cinderpath

> Turn ambiguous work into a visible path

A Linear-style project and issue tracking application built with modern web technologies. Cinderpath helps teams organize work, track progress, and collaborate effectively with an intuitive interface and powerful features.

## Features

- **Issue Management**: Create, track, and manage issues with status, priority, and assignees
- **Kanban Board**: Visual drag-and-drop board to manage issue workflows
- **Team Organization**: Multiple teams and projects within workspaces
- **Real-time Updates**: WebSocket support for live collaboration
- **Session Authentication**: Secure login with Argon2 password hashing
- **Full-text Search**: Find issues quickly with PostgreSQL search
- **Comments & Mentions**: Collaborate with inline comments and @mentions
- **Activity Tracking**: Complete audit trail of all changes
- **Saved Views**: Custom filtered views for personal workflows

## Tech Stack

### Backend
- **Fastify** - Fast and low overhead web framework
- **Prisma** - Type-safe database ORM
- **PostgreSQL 16** - Robust relational database
- **Argon2** - Secure password hashing
- **WebSocket** - Real-time updates
- **Zod** - Schema validation

### Frontend
- **React 18** - UI library
- **Vite** - Fast build tool
- **React Router 6** - Client-side routing
- **TanStack Query** - Data fetching and caching
- **Tailwind CSS** - Utility-first styling

### Monorepo
- **pnpm workspaces** - Fast, efficient package manager
- **TypeScript strict mode** - Type safety throughout
- **Shared packages**: domain, validation, ui

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- Docker & Docker Compose

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/ashnabashir/cinderpath.git
cd cinderpath
```

2. **Install dependencies**

```bash
pnpm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
```

The default `.env` configuration works out of the box for local development.

4. **Start PostgreSQL**

```bash
docker compose up -d
```

5. **Run database migrations**

```bash
pnpm db:migrate
```

6. **Seed the database**

```bash
pnpm db:seed
```

7. **Start the development servers**

```bash
pnpm dev
```

The application will be available at:
- **Web**: http://localhost:5173
- **API**: http://localhost:3001

## Test Credentials

The seed script creates test accounts you can use immediately:

| Email | Password | Workspace | Role |
|-------|----------|-----------|------|
| alice@cinderpath.dev | password123 | Acme Corporation | Owner |
| bob@cinderpath.dev | password123 | Both workspaces | Owner/Admin |
| carol@cinderpath.dev | password123 | Acme Corporation | Member |
| dave@cinderpath.dev | password123 | Startup Inc | Member |

### Seeded Data

- **2 Workspaces**: Acme Corporation, Startup Inc
- **3 Teams**: Engineering (ENG), Product (PROD), Core Team (CORE)
- **3 Projects**: Platform, Dashboard Redesign, MVP Launch
- **2 Cycles**: Sprint 1, Sprint 2
- **Multiple Workflow Statuses**: Backlog, Todo, In Progress, In Review, Done
- **8+ Issues** with various statuses, priorities, and assignments
- **Labels**: bug, feature, enhancement
- **Comments** on several issues

## Architecture

```
cinderpath/
├── apps/
│   ├── api/              # Fastify REST API + WebSocket
│   │   ├── prisma/       # Database schema and migrations
│   │   └── src/
│   │       ├── lib/      # DB, auth, WebSocket utilities
│   │       ├── routes/   # API endpoints
│   │       └── index.ts  # Server entry point
│   └── web/              # React frontend
│       ├── public/       # Static assets
│       └── src/
│           ├── lib/      # API client, auth context
│           ├── pages/    # Route pages
│           └── components/
├── packages/
│   ├── domain/           # Shared TypeScript types
│   ├── validation/       # Zod schemas
│   └── ui/               # Shared React components
└── docker-compose.yml    # PostgreSQL container
```

## Data Model

### Core Entities

- **User**: Authentication and profile
- **Workspace**: Top-level organization
- **WorkspaceMembership**: User roles (owner, admin, member)
- **Team**: Sub-organization within workspace
- **TeamMembership**: Team membership
- **Project**: Collection of related issues
- **Cycle**: Time-boxed sprint/milestone
- **WorkflowStatus**: Customizable issue states
- **Issue**: Core work item
- **Label**: Categorization tags
- **Comment**: Discussion threads
- **Reaction**: Emoji reactions on comments
- **ActivityEvent**: Audit log
- **Notification**: User alerts
- **SavedView**: Filtered issue views

## Available Commands

### Development

```bash
pnpm dev              # Start all services
pnpm build            # Build all packages
pnpm typecheck        # Type check all packages
pnpm lint             # Lint all packages
```

### Database

```bash
pnpm db:migrate       # Run migrations (production)
pnpm db:migrate:dev   # Run migrations (development)
pnpm db:seed          # Seed test data
pnpm db:studio        # Open Prisma Studio
pnpm db:reset         # Reset database (destructive)
```

### Testing

```bash
pnpm test             # Run unit/integration tests
pnpm test:e2e         # Run E2E tests (Playwright)
```

## API Endpoints

### Authentication
- `POST /auth/register` - Create account
- `POST /auth/login` - Sign in
- `POST /auth/logout` - Sign out
- `GET /auth/me` - Current user
- `POST /auth/workspace` - Select workspace

### Workspaces
- `GET /workspaces` - List user workspaces
- `POST /workspaces` - Create workspace
- `GET /workspaces/:id` - Get workspace
- `PATCH /workspaces/:id` - Update workspace

### Teams
- `GET /teams` - List teams
- `POST /teams` - Create team
- `GET /teams/:id` - Get team
- `PATCH /teams/:id` - Update team
- `POST /teams/:id/members` - Add member
- `DELETE /teams/:id/members/:userId` - Remove member

### Issues
- `GET /issues` - List issues (filterable, searchable)
- `POST /issues` - Create issue
- `GET /issues/:id` - Get issue
- `PATCH /issues/:id` - Update issue
- `DELETE /issues/:id` - Delete issue

### Comments
- `POST /issues/:issueId/comments` - Add comment
- `PATCH /comments/:id` - Update comment
- `DELETE /comments/:id` - Delete comment
- `POST /comments/:id/reactions` - Add reaction
- `DELETE /comments/:id/reactions/:emoji` - Remove reaction

### Projects, Cycles, Workflow Statuses, Labels, Notifications, Saved Views
- Full CRUD endpoints for each entity

## Key Features in Detail

### Workspace-scoped Authorization
Every API request validates:
1. User is authenticated
2. User has selected a workspace
3. User has access to the requested resource
4. User has appropriate permissions for the action

### Real-time Updates
WebSocket connections broadcast events to all connected clients in a workspace:
- Issue created/updated/deleted
- Comment added/updated/deleted
- Status changes
- Assignment changes

### Activity Tracking
All significant actions are logged to `activity_events` table:
- Who performed the action
- What changed
- When it happened
- Metadata about the change

### Notifications
Users receive notifications for:
- Issue assignment
- @mentions in comments
- Replies to their comments

### Full-text Search
PostgreSQL full-text search on:
- Issue titles
- Issue descriptions
- Case-insensitive matching

### Saved Views
Users can:
- Save filtered issue queries
- Share views with team
- Access via stable URLs

## Branding

**Color Palette** (Cinderpath original):
- **Ember Coral**: `#E95F4D` (primary)
- **Mint Accent**: `#5FE9A0` (success/accent)
- **Ink**: `#0F1419` (background)
- **Surface Base**: `#1A1F27`
- **Surface Elevated**: `#252B35`

**Logo**: Waypoint/trail icon (custom design) - three connected waypoints representing the journey from ambiguous to clear

**Empty States**: Topographic line patterns using CSS

## Security

- **Password Hashing**: Argon2 (memory-hard, resistant to GPU attacks)
- **Session Management**: HTTP-only cookies, secure in production
- **Input Validation**: Zod schemas on all API inputs
- **Authorization**: Workspace-scoped checks on every protected route
- **SQL Injection**: Prevented by Prisma query builder
- **XSS**: React auto-escaping + Content-Security-Policy

## Development Decisions

### Why Fastify?
- Fastest Node.js web framework
- Native TypeScript support
- Excellent plugin ecosystem
- Built-in schema validation

### Why Prisma?
- Type-safe database access
- Excellent DX with migrations
- Generated types match DB schema
- Supports PostgreSQL features

### Why PostgreSQL?
- Robust ACID compliance
- Full-text search built-in
- JSON support for metadata
- Mature, battle-tested

### Why Monorepo?
- Shared types across frontend/backend
- Single source of truth for domain logic
- Easier to coordinate changes
- Better DX with TypeScript

### Why pnpm?
- Faster than npm/yarn
- Efficient disk usage (content-addressable store)
- Strict by default (no phantom dependencies)
- Workspace support

## Offline Operation

Cinderpath works fully offline after initial setup:
- No external APIs required
- No email delivery (in-app notifications only)
- Local filesystem for uploads
- In-process WebSocket (no Redis)

## Production Deployment

For production deployment:

1. Update `.env` with production values
2. Set `SESSION_SECRET` to a random 32+ character string
3. Set `NODE_ENV=production`
4. Run `pnpm build`
5. Run migrations: `pnpm db:migrate`
6. Start services: `node apps/api/dist/index.js` and serve `apps/web/dist`

Consider adding:
- Reverse proxy (nginx/Caddy) for HTTPS
- Process manager (PM2) for API
- Database backups
- Monitoring (Sentry, Datadog)

## Contributing

This is a personal project built for demonstrating full-stack development skills. It is not accepting external contributions.

## License

Private repository - All rights reserved

## Author

Built by ashnabashir
