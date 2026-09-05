# progress.md — Current Status

> Living tracker. Update this at the end of every working session — this is what an agent
> (Claude Code, Kiro) should read to know "where did we leave off" without re-reading every other
> doc from scratch.

## Current phase
**Phase 1 — Core MVP** (see `development_roadmap.md`)

## Current milestone
**Milestone 0 — Environment & scaffolding** — not yet started.

## Snapshot (as of 2026-07-20)

| Milestone | Status |
|---|---|
| 0. Environment & scaffolding | Not started |
| 1. Auth | Not started |
| 2. Session creation | Not started |
| 3. Check-in | Not started |
| 4. Reporting | Not started |
| 5. Polish pass | Not started |

## What's done so far
- Read and internalized all three source documents (Pitch, Rulebook, Working Book).
- Made key architecture decisions: React/TS/Tailwind/shadcn frontend (Flutter deferred), FastAPI +
  PostgreSQL backend, local-only deployment, monorepo with `main`/`frontend`/`backend` branches.
- Full documentation set written (this file plus the 10 others listed in `context.md §5`).

## What's next
1. Create Repo A (public, docs) and Repo B (private, monorepo with `main`/`frontend`/`backend`
   branches).
2. Push this documentation set to Repo A's root and mirror it under Repo B's `/docs`.
3. Scaffold Milestone 0 (see `development_roadmap.md §2`) on both branches.

## Blockers
None currently.

## Updated (2026-07-20, post-consolidation)

**API Contract consolidation complete:**
- All 12 endpoint specifications now consolidated into one `API_contract.md` file
- Markdown format is cleaner and easier to navigate than separate JSON files
- Individual `api-contract-*.json` files are deprecated (can be ignored/deleted)

**Collaboration guides added:**
- `COLLABORATION_GUIDE.md` — how frontend and backend developers coordinate
- `FIRST_STEPS.md` — day-by-day checklist for the frontend developer's first week

## Notes for next session
- No code exists yet — everything below Milestone 0 is still theoretical and should be validated
  against reality as it's built (update `enhancements.md` if something in these docs turns out to
  be wrong once real code exists).

---

# Updated (2026-07-25, Phase 2 Kickoff)

## Documentation Review

The project documentation has entered its Phase 2 review cycle.

Rather than replacing the existing documentation, each document is being reviewed and extended to
support implementation while preserving the original Phase 1 architectural decisions.

Completed documentation reviews:

| Document | Status |
|---|---|
| `system_architecture.md` | ✅ Phase 2 extension added |
| `README.md` | ✅ Phase 2 extension added |

Remaining documentation will be reviewed sequentially following the repository structure.

## Current Phase

**Phase 2 — Core Implementation**

The project is transitioning from planning into implementation.

## Current Milestone

**Milestone 0 — Documentation Refinement & Project Foundation**

Current objectives:

- Review every existing document.
- Extend documentation for Phase 2 implementation.
- Preserve Phase 1 architectural decisions.
- Finalize implementation guidance before development begins.

## Current Development Status

| Area | Status |
|---|---|
| Documentation Review | 🚧 In Progress |
| Backend Development | Preparing |
| Frontend Development | Preparing |
| Database Development | Preparing |
| Testing | Not Started |
| Deployment | Not Started |

## Repository Status

### Repository A (Documentation)

- ✅ Documentation structure finalized.
- ✅ Previous documentation restructuring reverted.
- ✅ Phase 2 documentation review in progress.

### Repository B (Development)

- ✅ Documentation synchronized with Repository A.
- ✅ Initial backend project structure created.
- ⏳ Backend implementation will begin after documentation review is completed.

## Next Steps

1. Complete the review of all documentation files.
2. Finalize Phase 2 implementation documentation.
3. Begin Backend Milestone 0 implementation.
4. Begin Frontend Milestone 0 implementation.
5. Continue updating this document at the end of every working session.

## Notes

The documentation review follows an incremental approach:

- Understand the existing document.
- Validate its intended purpose.
- Extend the document for Phase 2.
- Preserve existing architectural decisions.
- Continue to the next document.

This process ensures the documentation remains the authoritative reference throughout implementation.

---

# Updated (2026-07-29, Phase 3 Documentation Complete)

## Documentation Status

The backend documentation review and extension for Phase 3 has been completed.

The project documentation now supports:

- Phase 1 — Attendance
- Phase 2 — Attendance Monitoring
- Phase 3 — Activity Management

The documentation has been extended without modifying the original Phase 1 architecture.

---

## Completed Documentation

### Core Documents

| Document | Status |
|----------|--------|
| README.md | ✅ Complete |
| system_architecture.md | ✅ Complete |
| PRD.md | ✅ Phase 3 complete |
| API_contract.md | ✅ Phase 3 complete |
| backend_database_schema.md | ✅ Phase 3 complete |
| backend_architecture.md | ✅ Phase 3 complete |
| backend_services.md | ✅ Phase 3 complete |
| backend_api_implementation.md | ✅ Phase 3 complete |
| backend_testing.md | ✅ Phase 3 complete |
| backend_todo.md | ✅ Phase 3 complete |
| backend_authentication.md | ✅ Phase 3 complete |
| backend_environment.md | ✅ Phase 3 complete |

---

## Current Phase

**Phase 3 — Documentation Complete**

Documentation is considered the authoritative reference for backend implementation.

---

## Current Milestone

**Documentation Complete — Ready for Backend Development**

Current objectives:

- Begin backend implementation.
- Follow backend_todo.md milestone sequence.
- Keep API contracts unchanged.
- Cross-check implementation against documentation after every milestone.

---

## Development Status

| Area | Status |
|------|--------|
| Documentation | ✅ Complete |
| Backend Development | 🚀 Ready to Start |
| Frontend Development | 🚀 Ready to Start |
| Database Design | ✅ Complete |
| API Design | ✅ Complete |
| Testing Strategy | ✅ Complete |
| Deployment | Planning |

---

## Repository Status

### Repository A (Documentation)

- ✅ Documentation finalized.
- ✅ Repository archived.
- ✅ Used as the authoritative documentation source.

### Repository B (Development)

- ✅ Documentation synchronized.
- ✅ Ready for backend implementation.
- ⏳ Development follows backend_todo.md milestones.

---

## Immediate Next Steps

1. Begin Backend Milestone 12 (Activity Management) if implementing Phase 3 directly.
2. Continue following backend_todo.md milestone order.
3. Verify implementation against API_contract.md after every milestone.
4. Run relevant tests after each completed milestone.
5. Update progress.md after every working session.

---

## Documentation Principles

The following rules remain unchanged:

- Preserve API contracts.
- Preserve backward compatibility.
- Extend documentation instead of rewriting.
- Keep business rules centralized.
- Cross-check implementation with Repository A documentation.
- Record any proposed changes in enhancements.md before implementation.

---

## Overall Progress

| Phase | Status |
|--------|--------|
| Phase 1 Documentation | ✅ Complete |
| Phase 2 Documentation | ✅ Complete |
| Phase 3 Documentation | ✅ Complete |
| Backend Implementation | ⏳ Pending |
| Frontend Implementation | ⏳ Pending |
| Integration Testing | ⏳ Pending |

---

## Notes for Next Session

Backend implementation can begin immediately.

Implementation order:

1. Database migrations
2. Models
3. Repositories
4. Services
5. API Routes
6. Testing
7. Documentation verification

All implementation should follow the finalized documentation set.

# Updated (2026-07-29, Phase 3 Documentation Complete)

## Documentation Status

The Phase 3 documentation review and extension has been completed for both backend and frontend development.

The project documentation now supports:

- Phase 1 — Attendance
- Phase 2 — Attendance Monitoring
- Phase 3 — Activity Management

Existing architectural decisions have been preserved while extending the documentation for the Activity Layer.

The documentation set is now the authoritative reference for implementation.

---

## Completed Documentation

### Core Documents

| Document | Status |
|----------|--------|
| `README.md` | ✅ Complete |
| `system_architecture.md` | ✅ Complete |
| `PRD.md` | ✅ Phase 3 complete |
| `API_contract.md` | ✅ Phase 3 complete |

### Backend Documents

| Document | Status |
|----------|--------|
| `backend_database_schema.md` | ✅ Phase 3 complete |
| `backend_architecture.md` | ✅ Phase 3 complete |
| `backend_services.md` | ✅ Phase 3 complete |
| `backend_api_implementation.md` | ✅ Phase 3 complete |
| `backend_testing.md` | ✅ Phase 3 complete |
| `backend_todo.md` | ✅ Phase 3 complete |
| `backend_authentication.md` | ✅ Phase 3 complete |
| `backend_environment.md` | ✅ Phase 3 complete |
| `rules_backend.md` | ✅ Phase 3 complete |

### Frontend Documents

| Document | Status |
|----------|--------|
| `frontend_ui_spec.md` | ✅ Phase 3 complete |
| `frontend_routing.md` | ✅ Phase 3 complete |
| `frontend_state_management.md` | ✅ Phase 3 complete |
| `frontend_component_guidelines.md` | ✅ Phase 3 complete |
| `frontend_design_system.md` | ✅ Phase 3 complete |
| `rules_frontend.md` | ✅ Phase 3 complete |
| `frontend_todo.md` | ✅ Phase 3 complete |

---

## Current Phase

**Phase 3 — Documentation Complete**

Backend and frontend documentation are ready to guide Activity Layer implementation.

---

## Current Milestone

**Documentation Complete — Ready for Implementation**

Current objectives:

- Begin Phase 3 backend implementation.
- Begin Phase 3 frontend implementation when appropriate.
- Follow the documented implementation milestones.
- Keep API contracts unchanged.
- Preserve backward compatibility.
- Cross-check implementation against documentation after every milestone.

---

## Development Status

| Area | Status |
|------|--------|
| Phase 1 Documentation | ✅ Complete |
| Phase 2 Documentation | ✅ Complete |
| Phase 3 Backend Documentation | ✅ Complete |
| Phase 3 Frontend Documentation | ✅ Complete |
| Database Design | ✅ Complete |
| API Design | ✅ Complete |
| Backend Development | 🚀 Ready |
| Frontend Development | 🚀 Ready |
| Integration Testing | ⏳ Pending |
| Deployment | Planning |

---

## Repository Status

### Repository A — Documentation

- ✅ Documentation finalized.
- ✅ Repository archived/read-only.
- ✅ Used as the authoritative documentation reference.

### Repository B — Development

- ✅ Documentation synchronized.
- ✅ Backend implementation may proceed using `backend_todo.md`.
- ✅ Frontend implementation may proceed using `frontend_todo.md`.
- ⏳ Phase 3 implementation pending.

---

## Phase 3 Implementation Scope

Phase 3 introduces the Activity Layer.

Major capabilities include:

- activity creation and management;
- volunteer activity assignment;
- assignment execution;
- evidence submission;
- activity review;
- Needs Changes and resubmission workflow;
- activity verification;
- activity templates;
- activity history;
- activity reporting;
- activity assignment notifications;
- supported offline activity synchronization.

Implementation must follow the approved API contract and documented business rules.

---

## Immediate Next Steps

### Backend

1. Follow the Phase 3 milestones defined in `backend_todo.md`.
2. Implement required database migrations.
3. Implement models and repositories.
4. Implement services and business rules.
5. Implement API routes.
6. Run relevant tests after each milestone.
7. Cross-check implementation against Repository A documentation.

### Frontend

1. Follow the Activity Management tasks defined in `frontend_todo.md`.
2. Implement Activity Layer routes.
3. Implement Activity Layer state management.
4. Build reusable Activity Layer components.
5. Integrate only documented API endpoints.
6. Implement loading, error, empty, and offline states.
7. Run relevant frontend tests.
8. Cross-check implementation against Repository A documentation.

---

## Implementation Rules

The following rules remain mandatory:

- Do not modify API contracts without approval.
- Preserve backward compatibility.
- Existing endpoints must remain unchanged unless explicitly approved.
- New capabilities should use approved documented endpoints.
- Backend remains authoritative for business decisions.
- Frontend must not reproduce backend business rules.
- Business rules should remain centralized.
- Run relevant tests after each completed milestone.
- Cross-check implementation with Repository A after every milestone.
- Proposed contract or architecture changes belong in `enhancements.md`.
- If documentation is unclear or contradictory, stop and request clarification before implementation.

---

## Phase 3 Key Decisions

The following decisions are considered finalized for implementation:

- Activity Review uses `NEEDS_CHANGES` and `VERIFIED`.
- Activity Review does not use a separate `REJECTED` state.
- `NEEDS_CHANGES` requires administrator remarks.
- Members may correct and resubmit after `NEEDS_CHANGES`.
- Submitted assignments remain read-only unless returned with a NEEDS_CHANGES decision.
- Completed submissions remain viewable.
- Verified submissions remain read-only.
- Activity evidence supports a maximum of 10 photographs.
- Activity evidence supports a maximum of 2 videos.
- Each video must be less than 1 minute.
- Submitted evidence remains permanently associated with its activity history.
- One administrator/reviewer is assumed for the current scope.
- Members receive activity-assignment notifications.
- Members cannot independently abandon an activity after starting it.
- Late-joining members receive work after discussion with the administrator.
- Supported offline activity information is stored locally and synchronized when connectivity returns.
- Evidence lost before successful synchronization must be captured again.
- Templates create independent activities.

---

## Overall Progress

| Phase | Documentation | Implementation |
|-------|---------------|----------------|
| Phase 1 | ✅ Complete | Existing implementation |
| Phase 2 | ✅ Complete | Existing / ongoing implementation |
| Phase 3 | ✅ Complete | ⏳ Ready to begin |

---

## Notes for Next Session

Phase 3 documentation work is complete.

The next development session should begin from the appropriate implementation roadmap rather than redesigning the documented requirements.

Backend implementation reference:

`backend_todo.md`

Frontend implementation reference:

`frontend_todo.md`

API authority:

`API_contract.md`

Business rule authority:

`rules_backend.md`

Frontend behavior authority:

`rules_frontend.md`

Any implementation conflict with the documentation should be resolved before changing the documented contract.

# Updated (2026-09-06, Phase 4 Production Hardening Documentation Complete)

## Documentation Status

The Phase 4 documentation review and extension has been completed.

The documentation now covers the complete system lifecycle:

- Phase 1 — Core MVP
- Phase 2 — Attendance Monitoring
- Phase 3 — Activity Management
- Phase 4 — Production Hardening

Phase 4 extends the existing architecture without replacing or changing the established
business functionality from Phases 1–3.

---

## Current Phase

**Phase 4 — Production Hardening Documentation Complete**

The complete documentation set is now ready to guide implementation of the production-hardening
capabilities.

---

## Current Milestone

**Documentation Complete — Ready for Phase 4 Implementation**

Current objectives:

- Begin Phase 4 implementation according to the approved roadmap.
- Follow the backend and frontend Phase 4 milestone sequences.
- Preserve the approved API contracts and business rules.
- Keep the backend authoritative for all business decisions.
- Cross-check implementation against the documentation after every milestone.

---

## Documentation Status

### Core Documents

| Document | Status |
|----------|--------|
| `README.md` | ✅ Complete |
| `system_architecture.md` | ✅ Phase 4 complete |
| `PRD.md` | ✅ Phase 4 complete |
| `API_contract.md` | ✅ Phase 4 complete |
| `development_roadmap.md` | ✅ Phase 4 complete |
| `deployment_guide.md` | ✅ Phase 4 complete |

### Backend Documents

| Document | Status |
|----------|--------|
| `backend_database_schema.md` | ✅ Phase 4 complete |
| `backend_architecture.md` | ✅ Phase 4 complete |
| `backend_services.md` | ✅ Phase 4 complete |
| `backend_api_implementation.md` | ✅ Phase 4 complete |
| `backend_testing.md` | ✅ Phase 4 complete |
| `backend_todo.md` | ✅ Phase 4 complete |
| `backend_authentication.md` | ✅ Phase 4 complete |
| `backend_environment.md` | ✅ Phase 4 complete |
| `rules_backend.md` | ✅ Phase 4 complete |

### Frontend Documents

| Document | Status |
|----------|--------|
| `frontend_ui_spec.md` | ✅ Phase 4 complete |
| `frontend_routing.md` | ✅ Phase 4 complete |
| `frontend_statement_management.md` | ✅ Phase 4 complete |
| `frontend_component_guidelines.md` | ✅ Phase 4 complete |
| `frontend_design_system.md` | ✅ Phase 4 complete |
| `rules_frontend.md` | ✅ Phase 4 complete |
| `frontend_todo.md` | ✅ Phase 4 complete |

---

## Development Status

| Area | Status |
|------|--------|
| Phase 1 Documentation | ✅ Complete |
| Phase 2 Documentation | ✅ Complete |
| Phase 3 Documentation | ✅ Complete |
| Phase 4 Documentation | ✅ Complete |
| Backend Development | ⏳ Pending |
| Frontend Development | ⏳ Pending |
| Integration Testing | ⏳ Pending |
| Production Deployment | ⏳ Pending |

---

## Repository Status

### Repository A — Documentation

- ✅ Documentation finalized.
- ✅ Repository remains the authoritative documentation reference.
- ✅ Repository is archived/read-only.

### Repository B — Development

- ✅ Documentation synchronized with Repository A.
- ⏳ Production implementation pending.
- ⏳ Backend and frontend implementation will follow their respective Phase 4 roadmaps.

---

## Phase 4 Implementation Scope

Phase 4 hardens the completed attendance and activity system for production use.

### Offline Synchronization

- Persistent frontend offline queue using IndexedDB or equivalent persistent client-side storage.
- Unique client-generated operation IDs.
- Offline operation persistence across reloads and restarts.
- Automatic synchronization after connectivity is restored.
- Required operation ordering and dependencies.
- Idempotent synchronization and safe retries.
- Partial synchronization failure handling.
- Evidence synchronization before dependent activity submission.
- Backend validation through the appropriate business service.

There is no PostgreSQL offline queue table.

### Audit Logging

- Immutable, append-only audit records.
- Audit history for relevant authentication, attendance, activity, evidence, review,
  administrative, security, and backup actions.
- Administrator-focused read-only audit access.
- Audit history remains available independently of later resource deletion where required.

### Suspicious Activity & Spoofing

- Backend-generated suspicious-activity and spoofing events.
- Use of reliable platform signals where available.
- Security event severity and investigation status.
- Administrator investigation and resolution workflow.

Spoofing detection is not guaranteed.

The frontend does not independently determine spoofing and does not automatically ban users,
invalidate attendance, or make disciplinary decisions.

### Backup & Recovery

- Full backups.
- Incremental backups.
- Differential backups.
- Backup metadata and status tracking.
- Backup verification.
- Retention handling.
- Recovery validation.
- Administrator-controlled backup management.

Backup files remain external to PostgreSQL; PostgreSQL stores backup metadata.

A failed or unverified newer backup must not replace an older verified recovery point.

### Deployment & Production Hardening

- Production environment configuration.
- Secure configuration and secrets handling.
- Production logging and error handling.
- Health/readiness verification.
- Provider-agnostic deployment.
- Rollback to the previous stable deployment.
- Production UX, accessibility, responsiveness, and route protection.
- Background processing isolated from request handling.

Background processing is supporting infrastructure and is not a separate Phase 4 feature.

---

## Phase 4 Implementation Milestones

### Milestone 1 — Offline Foundation

- Implement persistent offline storage.
- Implement client-generated operation IDs.
- Persist queued operations.
- Support appropriate offline navigation.
- Distinguish local state from server-confirmed state.

**Definition of done:** Supported operations can be created offline, persist safely, and remain ready
for synchronization.

### Milestone 2 — Synchronization

- Implement synchronization service and APIs.
- Implement ordering and dependency handling.
- Implement idempotent processing.
- Implement automatic synchronization after reconnection.
- Implement retry and partial-failure handling.
- Verify evidence-before-submission dependencies.

**Definition of done:** Offline operations synchronize correctly without duplicate processing and
with required ordering preserved.

### Milestone 3 — Audit & Security

- Implement audit logging.
- Implement suspicious-activity/spoofing event handling.
- Implement security event status and resolution.
- Implement administrator audit and security interfaces.

**Definition of done:** Relevant actions are auditable and security events can be investigated and
resolved by authorized administrators.

### Milestone 4 — Backup & Recovery

- Implement backup management.
- Implement Full, Incremental, and Differential backup handling.
- Implement verification.
- Implement retention and recovery validation.
- Implement administrator backup interfaces.

**Definition of done:** Verified recovery points can be identified and recovery procedures have been
validated.

### Milestone 5 — Production UX & Deployment

- Complete production loading, empty, and error states.
- Complete responsive and accessibility validation.
- Complete route protection.
- Complete production configuration.
- Complete logging and health checks.
- Complete deployment and rollback validation.

**Definition of done:** The system can be deployed using the documented deployment process and
operates correctly under production conditions.

### Milestone 6 — Final Verification

- Verify offline operation.
- Verify synchronization and idempotency.
- Verify audit logging.
- Verify suspicious-activity handling.
- Verify security event resolution.
- Verify backup and recovery.
- Verify deployment.
- Verify frontend/backend contract consistency.
- Run regression testing across Phases 1–4.
- Resolve remaining production issues.

**Definition of done:** The complete system can be demonstrated from authentication through
attendance, activity management, production synchronization, security/audit handling, backup and
recovery, and deployment without manual workarounds.

---

## Implementation Rules

The following rules remain mandatory:

- Preserve approved API contracts.
- Preserve backward compatibility.
- Backend remains authoritative.
- Frontend must not duplicate backend business rules.
- Business rules remain centralized in the backend.
- Offline operations must use the same applicable business rules as online operations.
- Synchronization must be idempotent.
- Required operation ordering and dependencies must be preserved.
- Audit records are immutable and append-only.
- Spoofing detection must not be treated as guaranteed.
- Security events must not automatically impose disciplinary decisions.
- Failed or unverified backups must not replace verified recovery points.
- Background processing must remain isolated from request handling.
- Run relevant tests after every completed milestone.
- Cross-check implementation against the documentation after every milestone.
- Record proposed architectural changes in `enhancements.md`.
- Stop and resolve documentation conflicts before changing implementation or contracts.

---

## Phase 4 Key Decisions

The following decisions are finalized:

- Offline queue is stored on the frontend using persistent client-side storage.
- PostgreSQL does not contain an offline synchronization queue table.
- Each offline operation has a unique client-generated operation ID.
- Retries reuse the same operation ID.
- Synchronization is idempotent.
- Required operation ordering and dependencies are preserved.
- Evidence must synchronize before dependent activity submission.
- Backend remains the single source of truth.
- Audit Logs are immutable and read-only.
- Audit records remain available independently of resource deletion where required.
- Existing `spoofing_events` table is retained.
- Spoofing detection generates security events without automatic enforcement.
- Frontend does not determine spoofing or impose disciplinary action.
- Existing `backup_metadata` is retained.
- Full, Incremental, and Differential backups are supported.
- Backup files remain external to PostgreSQL.
- Unverified or failed backups are not valid recovery points.
- Older verified recovery points remain available if a newer backup fails.
- Production deployment remains hosting-provider independent.
- Rollback restores the previous stable deployment.
- Background processing is supporting infrastructure, not a separate Phase 4 feature.

---

## Overall Progress

| Phase | Documentation | Implementation |
|-------|---------------|----------------|
| Phase 1 | ✅ Complete | ✅ Complete |
| Phase 2 | ✅ Complete | ✅ Complete |
| Phase 3 | ✅ Complete | ⏳ Planned |
| Phase 4 | ✅ Complete | ⏳ Not Started |

---

## Notes for Next Session

Phase 4 documentation is complete.

The next development session should begin from the approved implementation roadmaps rather than
redesigning the documented requirements.

### Backend

Follow:

`backend_todo.md`

### Frontend

Follow:

`frontend_todo.md`

### API Authority

`API_contract.md`

### Backend Business Rules

`rules_backend.md`

### Frontend Rules

`rules_frontend.md`

### Deployment

`deployment_guide.md`

All implementation must remain consistent with the finalized documentation set.

Any conflict discovered during implementation must be resolved before changing the documented
architecture, API contract, or business rules.