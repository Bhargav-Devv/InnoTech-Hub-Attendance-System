"""FastAPI main application."""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.api import auth, sessions, attendance, presence, reports, activities, assignments, progress, reviews, templates, blocks, notifications, tickets, activity_history

# Create FastAPI app
app = FastAPI(
    title=settings.APP_TITLE,
    version=settings.APP_VERSION,
    debug=settings.DEBUG
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static evidence storage directory
EVIDENCE_STORAGE_DIR = Path(os.getenv("EVIDENCE_STORAGE_PATH", "./storage/evidence"))
EVIDENCE_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/storage/evidence", StaticFiles(directory=str(EVIDENCE_STORAGE_DIR)), name="evidence")

# Register routers
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(auth.me_router, tags=["Authentication"])  # /me endpoint at root level
app.include_router(sessions.router, prefix="/sessions", tags=["Sessions"])
app.include_router(attendance.router, prefix="/attendance", tags=["Attendance"])
app.include_router(presence.router, prefix="/presence", tags=["Presence"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])
app.include_router(activities.router, prefix="/activities", tags=["Activities"])
app.include_router(assignments.router, tags=["Assignments"])
app.include_router(progress.router, tags=["Progress"])
app.include_router(reviews.router, tags=["Reviews"])
app.include_router(templates.router, tags=["Templates"])
app.include_router(blocks.router, prefix="/blocks", tags=["Blocks"])
app.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
app.include_router(tickets.router, prefix="/tickets", tags=["Tickets"])
app.include_router(activity_history.router, prefix="/activity", tags=["Activity History"])


@app.get("/")
def root():
    """API root endpoint."""
    return {
        "message": "InnoTech Hub Attendance API - Phase 2",
        "version": settings.APP_VERSION,
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}
