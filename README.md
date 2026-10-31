# InnoTech-Hub Attendance & Activity Tracking System

A web-based attendance and activity tracking application that replaces manual sign-in sheets with verified, evidence-backed check-ins using GPS geofencing and live photo capture.

## Overview

The InnoTech-Hub system solves three key problems with manual attendance:

1. **Proxy attendance** — Anyone can sign a sheet on someone else's behalf
2. **No venue proof** — A checkmark doesn't prove someone was actually there
3. **Slow reporting** — Manual Excel sheets assembled after the fact, missing real-time visibility

The solution: Every attendance record includes GPS location, timestamp, live photo, and identity verification—all captured and validated server-side.

## Key Features

### Admin Capabilities
- Create and manage attendance sessions with venue boundaries (GPS coordinates + radius)
- Create and manage volunteer activities with templates
- Assign volunteers to activities
- Review evidence submissions and approve/request changes
- Generate Excel reports of attendance and activity data
- View audit logs of system actions

### Member Capabilities
- Check in to active sessions with GPS location and live photo
- View assigned activities and submit progress with photos/videos
- Track activity completion status
- View personal attendance and activity history
- Submit evidence supporting activity completion

### System Features
- Geofence validation for attendance check-ins
- Live camera photo verification
- Role-based access control (Admin, Member)
- JWT-based authentication with account lockout protection
- Local development mode with mock server
- Excel report export
- Audit trail tracking

## Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui |
| **Backend** | FastAPI + Python 3.11+ + SQLAlchemy ORM |
| **Database** | PostgreSQL 15+ |
| **Testing** | pytest (backend), vitest (frontend) |
| **Development** | Docker (optional), Git |

## Repository Structure

` + '' + `
.
├── backend/                    # FastAPI backend application
│   ├── app/
│   │   ├── api/               # API endpoints
│   │   ├── models/            # SQLAlchemy models
│   │   ├── services/          # Business logic
│   │   ├── schemas/           # Request/response schemas
│   │   └── core/              # Config, security, database
│   ├── alembic/               # Database migrations
│   ├── tests/                 # Test suite
│   └── requirements.txt       # Python dependencies
│
├── src/                        # React frontend application
│   ├── components/            # Reusable React components
│   ├── pages/                 # Page-level components
│   ├── services/              # API and utility services
│   ├── contexts/              # React context for state management
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript type definitions
│   └── lib/                   # Utilities and helpers
│
├── API_contract.md            # Complete API specification
├── deployment_guide.md        # Local setup instructions
├── context.md                 # Project context and orientation
├── PRD.md                     # Product requirements
├── system_architecture.md     # Architecture decisions
└── README.md                  # This file
` + '' + `

## Getting Started

### Quick Start (Mock Backend)

For rapid development and testing without a database:

See [GETTING_STARTED.md](GETTING_STARTED.md) for detailed instructions.

### Full Local Setup (Real Backend)

For detailed setup, see [deployment_guide.md](deployment_guide.md).

## Documentation

### For New Developers

Start with these in order:

1. **[context.md](context.md)** — Project overview, team structure, and repository organization
2. **[PRD.md](PRD.md)** — What the application does and scope (Phase 1, 2, 3, 4)
3. **[system_architecture.md](system_architecture.md)** — Tech decisions and high-level design
4. **[API_contract.md](API_contract.md)** — Complete API specification (authentication, endpoints, schemas)

### For Backend Development

- **[backend/rules_backend.md](backend/rules_backend.md)** — Backend coding conventions and security rules
- **[backend/backend_architecture.md](backend/backend_architecture.md)** — Service layer design
- **[backend/backend_database_schema.md](backend/backend_database_schema.md)** — Data model reference
- **[backend/backend_api_implementation.md](backend/backend_api_implementation.md)** — Endpoint implementation guide

### For Frontend Development

- **[frontend/rules_frontend.md](frontend/rules_frontend.md)** — Frontend coding conventions and design standards
- **[frontend/frontend_routing.md](frontend/frontend_routing.md)** — Page routes and navigation
- **[frontend/frontend_state_management.md](frontend/frontend_state_management.md)** — State management approach
- **[frontend/frontend_component_guidelines.md](frontend/frontend_component_guidelines.md)** — Component patterns

### Operations & Collaboration

- **[COLLABORATION_GUIDE.md](COLLABORATION_GUIDE.md)** — Daily sync workflow between backend and frontend teams
- **[development_roadmap.md](development_roadmap.md)** — Phases 1–4 breakdown and timeline
- **[progress.md](progress.md)** — Current status and completed milestones
- **[changelog.md](changelog.md)** — Version history and changes

## Development Workflow

### Branching Model

- **\main\** — Integration branch. Merged code from both frontend and backend that works end-to-end
- **\ackend\** — Backend developer's working branch. Backend code merges here first, then PR'd to \main\
- **\rontend\** — Frontend developer's working branch. Frontend code merges here first, then PR'd to \main\

### Testing

Run tests locally before pushing:

` + '' + `bash
# Backend tests
cd backend
pytest                    # Run all tests
pytest tests/unit/        # Run unit tests only
pytest --cov             # Run with coverage

# Frontend tests
npm run test              # Run vitest
npm run test:coverage     # Run with coverage report
` + '' + `

## API Reference

The application exposes REST endpoints for:

- **Authentication** — Login, user profile, account management
- **Sessions** — Create and manage attendance sessions
- **Attendance** — Check-in with GPS and photo
- **Activities** — Create, assign, and track volunteer activities
- **Evidence** — Submit and review photos/videos for activities
- **Reports** — Export attendance and activity data
- **Notifications** — Activity assignments and status updates
- **Audit** — View system action history

See [API_contract.md](API_contract.md) for the complete specification including all request/response shapes and error codes.

## Development Notes

- **Database**: PostgreSQL (local or Docker). Migrations managed via Alembic.
- **Authentication**: JWT tokens with role-based access control (Admin, Member).
- **Photos**: Stored locally in \ackend/media/\; configurable via \MEDIA_ROOT\ env var.
- **Reports**: Generated on-demand as Excel files via openpyxl.
- **Real-time features**: Notifications and status updates queried on page load (not WebSocket).

See [backend_environment.md](backend/backend_environment.md) for complete environment variable reference.

## Troubleshooting

- **Can't connect to backend?** Check the backend is running and VITE_API_BASE_URL is set in .env.local
- **Database errors?** Ensure PostgreSQL is running and DATABASE_URL is correctly set in backend/.env
- **Tests failing?** Run npm run verify (frontend) or pytest (backend)

For detailed troubleshooting, see [MANUAL_TESTING_GUIDE.md](MANUAL_TESTING_GUIDE.md).

## License

This project is private and proprietary to InnoTech-Hub. All rights reserved.

## Questions?

See [context.md](context.md) for team structure and how to reach the developers, or consult [COLLABORATION_GUIDE.md](COLLABORATION_GUIDE.md) for daily coordination.

