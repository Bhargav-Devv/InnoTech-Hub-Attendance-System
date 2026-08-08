"""Integration tests for background processing service."""

import pytest
import asyncio
from datetime import datetime, timezone

from app.services.background_service import BackgroundProcessingService


# Test helpers
class TaskTracker:
    """Helper class to track task execution."""
    
    def __init__(self):
        self.executions = []
        self.call_count = 0
    
    async def track_execution(self, task_name: str):
        """Track when a task executes."""
        self.call_count += 1
        self.executions.append({
            "task_name": task_name,
            "timestamp": datetime.now(timezone.utc),
            "call_number": self.call_count
        })


@pytest.mark.asyncio
async def test_execute_immediate_task():
    """Test immediate background task execution."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    # Execute immediate task
    await service.execute_immediate(tracker.track_execution, "immediate_task_1")
    
    # Wait for task to complete
    await service.wait_for_immediate_tasks()
    
    # Verify task executed
    assert tracker.call_count == 1
    assert tracker.executions[0]["task_name"] == "immediate_task_1"


@pytest.mark.asyncio
async def test_execute_multiple_immediate_tasks():
    """Test multiple immediate tasks execute concurrently."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    # Execute multiple immediate tasks
    await service.execute_immediate(tracker.track_execution, "task_1")
    await service.execute_immediate(tracker.track_execution, "task_2")
    await service.execute_immediate(tracker.track_execution, "task_3")
    
    # Wait for all tasks
    await service.wait_for_immediate_tasks()
    
    # Verify all tasks executed
    assert tracker.call_count == 3
    task_names = [exec["task_name"] for exec in tracker.executions]
    assert "task_1" in task_names
    assert "task_2" in task_names
    assert "task_3" in task_names


@pytest.mark.asyncio
async def test_immediate_task_with_parameters():
    """Test immediate task with multiple parameters."""
    service = BackgroundProcessingService()
    results = []
    
    async def task_with_params(a: int, b: int, name: str):
        results.append({"sum": a + b, "name": name})
    
    await service.execute_immediate(task_with_params, 5, 10, name="test")
    await service.wait_for_immediate_tasks()
    
    assert len(results) == 1
    assert results[0]["sum"] == 15
    assert results[0]["name"] == "test"


@pytest.mark.asyncio
async def test_schedule_interval_task():
    """Test scheduling interval-based tasks."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    # Start scheduler
    service.start_scheduler()
    
    try:
        # Schedule task to run every 1 second
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=1,
            task_id="test_interval",
            task_name="interval_task"
        )
        
        # Wait for task to execute at least twice
        await asyncio.sleep(2.5)
        
        # Verify task executed multiple times
        assert tracker.call_count >= 2
        assert all(exec["task_name"] == "interval_task" for exec in tracker.executions)
    
    finally:
        service.remove_scheduled_task("test_interval")
        service.shutdown_scheduler()


@pytest.mark.asyncio
async def test_schedule_cron_task():
    """Test scheduling cron-based tasks."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    # Start scheduler
    service.start_scheduler()
    
    try:
        # Get current time
        now = datetime.now()
        next_minute = (now.minute + 1) % 60
        
        # Schedule task for next minute
        service.schedule_cron_task(
            tracker.track_execution,
            cron_expression={"minute": str(next_minute), "second": "0"},
            task_id="test_cron",
            task_name="cron_task"
        )
        
        # Get scheduled tasks
        scheduled = service.get_scheduled_tasks()
        assert len(scheduled) == 1
        assert scheduled[0]["id"] == "test_cron"
    
    finally:
        service.remove_scheduled_task("test_cron")
        service.shutdown_scheduler()


@pytest.mark.asyncio
async def test_remove_scheduled_task():
    """Test removing a scheduled task."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    service.start_scheduler()
    
    try:
        # Schedule task
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=10,
            task_id="test_remove",
            task_name="removable_task"
        )
        
        # Verify task is scheduled
        scheduled = service.get_scheduled_tasks()
        assert len(scheduled) == 1
        
        # Remove task
        service.remove_scheduled_task("test_remove")
        
        # Verify task removed
        scheduled = service.get_scheduled_tasks()
        assert len(scheduled) == 0
    
    finally:
        service.shutdown_scheduler()


@pytest.mark.asyncio
async def test_get_scheduled_tasks():
    """Test retrieving scheduled task information."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    service.start_scheduler()
    
    try:
        # Schedule multiple tasks
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=30,
            task_id="task_1",
            task_name="task_1"
        )
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=60,
            task_id="task_2",
            task_name="task_2"
        )
        
        # Get scheduled tasks
        scheduled = service.get_scheduled_tasks()
        assert len(scheduled) == 2
        
        task_ids = [task["id"] for task in scheduled]
        assert "task_1" in task_ids
        assert "task_2" in task_ids
        
        # All tasks should have next_run_time
        for task in scheduled:
            assert task["next_run_time"] is not None
    
    finally:
        service.remove_scheduled_task("task_1")
        service.remove_scheduled_task("task_2")
        service.shutdown_scheduler()


@pytest.mark.asyncio
async def test_scheduler_start_stop():
    """Test starting and stopping the scheduler."""
    service = BackgroundProcessingService()
    
    # Scheduler should not be running initially
    assert not service.scheduler.running
    
    # Start scheduler
    service.start_scheduler()
    assert service.scheduler.running
    
    # Shutdown scheduler
    service.shutdown_scheduler()
    assert not service.scheduler.running


@pytest.mark.asyncio
async def test_replace_existing_scheduled_task():
    """Test that scheduling with same ID replaces existing task."""
    service = BackgroundProcessingService()
    tracker = TaskTracker()
    
    service.start_scheduler()
    
    try:
        # Schedule first task
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=30,
            task_id="replaceable_task",
            task_name="original"
        )
        
        # Schedule second task with same ID
        service.schedule_interval_task(
            tracker.track_execution,
            interval_seconds=60,
            task_id="replaceable_task",
            task_name="replaced"
        )
        
        # Should only have one task
        scheduled = service.get_scheduled_tasks()
        assert len(scheduled) == 1
        assert scheduled[0]["id"] == "replaceable_task"
    
    finally:
        service.remove_scheduled_task("replaceable_task")
        service.shutdown_scheduler()


@pytest.mark.asyncio
async def test_immediate_task_isolation():
    """Test that immediate tasks are isolated from each other."""
    service = BackgroundProcessingService()
    results = []
    
    async def failing_task():
        raise ValueError("Task failed")
    
    async def successful_task():
        results.append("success")
    
    # Execute failing and successful tasks
    await service.execute_immediate(failing_task)
    await service.execute_immediate(successful_task)
    
    # Wait for tasks
    await service.wait_for_immediate_tasks()
    
    # Successful task should complete despite failing task
    assert "success" in results
