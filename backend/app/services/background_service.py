"""Background processing service for immediate and scheduled tasks."""

import asyncio
from typing import Callable, Any, Optional
from datetime import datetime, timezone
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger


class BackgroundProcessingService:
    """
    Service for managing background tasks.
    
    Supports two types of background processing:
    1. Immediate background tasks - executed immediately after business operations
    2. Scheduled background tasks - executed independently on a schedule
    """
    
    def __init__(self):
        """Initialize background processing service."""
        self.scheduler = AsyncIOScheduler()
        self._immediate_tasks: list[asyncio.Task] = []
    
    def start_scheduler(self) -> None:
        """Start the background job scheduler."""
        if not self.scheduler.running:
            self.scheduler.start()
    
    def shutdown_scheduler(self) -> None:
        """Shutdown the background job scheduler."""
        if self.scheduler.running:
            self.scheduler.shutdown()
    
    async def execute_immediate(
        self,
        task_func: Callable,
        *args,
        **kwargs
    ) -> None:
        """
        Execute an immediate background task.
        
        Immediate tasks run asynchronously without blocking the main request.
        They are executed immediately after the business operation completes.
        
        Args:
            task_func: Async function to execute
            *args: Positional arguments for task_func
            **kwargs: Keyword arguments for task_func
        """
        task = asyncio.create_task(task_func(*args, **kwargs))
        self._immediate_tasks.append(task)
        
        # Clean up completed tasks
        self._immediate_tasks = [t for t in self._immediate_tasks if not t.done()]
    
    def schedule_interval_task(
        self,
        task_func: Callable,
        interval_seconds: int,
        task_id: str,
        *args,
        **kwargs
    ) -> None:
        """
        Schedule a task to run at fixed intervals.
        
        Args:
            task_func: Async function to execute
            interval_seconds: Interval between executions in seconds
            task_id: Unique identifier for this scheduled task
            *args: Positional arguments for task_func
            **kwargs: Keyword arguments for task_func
        """
        self.scheduler.add_job(
            task_func,
            trigger=IntervalTrigger(seconds=interval_seconds),
            id=task_id,
            args=args,
            kwargs=kwargs,
            replace_existing=True
        )
    
    def schedule_cron_task(
        self,
        task_func: Callable,
        cron_expression: dict,
        task_id: str,
        *args,
        **kwargs
    ) -> None:
        """
        Schedule a task using cron-like expression.
        
        Args:
            task_func: Async function to execute
            cron_expression: Dict with cron parameters (hour, minute, day_of_week, etc.)
            task_id: Unique identifier for this scheduled task
            *args: Positional arguments for task_func
            **kwargs: Keyword arguments for task_func
            
        Example:
            schedule_cron_task(
                backup_func,
                {"hour": 2, "minute": 0},  # Daily at 2:00 AM
                "daily_backup"
            )
        """
        self.scheduler.add_job(
            task_func,
            trigger=CronTrigger(**cron_expression),
            id=task_id,
            args=args,
            kwargs=kwargs,
            replace_existing=True
        )
    
    def remove_scheduled_task(self, task_id: str) -> None:
        """
        Remove a scheduled task.
        
        Args:
            task_id: ID of task to remove
        """
        try:
            self.scheduler.remove_job(task_id)
        except Exception:
            # Job doesn't exist or already removed
            pass
    
    def get_scheduled_tasks(self) -> list[dict]:
        """
        Get list of all scheduled tasks.
        
        Returns:
            List of dicts with task information
        """
        jobs = self.scheduler.get_jobs()
        return [
            {
                "id": job.id,
                "next_run_time": job.next_run_time.isoformat() if job.next_run_time else None,
                "trigger": str(job.trigger)
            }
            for job in jobs
        ]
    
    async def wait_for_immediate_tasks(self) -> None:
        """Wait for all immediate tasks to complete."""
        if self._immediate_tasks:
            await asyncio.gather(*self._immediate_tasks, return_exceptions=True)
            self._immediate_tasks.clear()


# Global instance
_background_service: Optional[BackgroundProcessingService] = None


def get_background_service() -> BackgroundProcessingService:
    """Get the global background service instance."""
    global _background_service
    if _background_service is None:
        _background_service = BackgroundProcessingService()
    return _background_service
