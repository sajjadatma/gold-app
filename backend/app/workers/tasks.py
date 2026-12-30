import asyncio
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from arq import Retry, create_pool, cron
from arq.connections import RedisSettings
from arq.worker import func
from sqlmodel import Session, select

from app.core.config import settings
from app.core.db import engine
from app.modules.generations.models import GenerationRequest
from app.modules.generations.service import run_generation
from app.modules.publishing.service import run_publish
from app.workers.maintenance import purge_expired_products_task


async def run_generation_task(ctx: dict[str, Any], request_id: str) -> None:
    del ctx

    def step() -> str:
        with Session(engine) as session:
            return run_generation(session, uuid.UUID(request_id)).status

    if await asyncio.to_thread(step) == "processing":
        raise Retry(defer=12)


async def recover_tasks(ctx: dict[str, Any]) -> None:
    # Only resume persisted submissions. A missing POST response is never retried.
    with Session(engine) as session:
        ids = session.exec(
            select(GenerationRequest.id).where(
                GenerationRequest.provider == "kie",
                GenerationRequest.status == "processing",
                GenerationRequest.updated_at < datetime.now(UTC) - timedelta(minutes=2),
            )
        ).all()
    for rid in ids:
        await ctx["redis"].enqueue_job(
            "run_generation_task", str(rid), _job_id=f"studio:{rid}"
        )


async def enqueue_generation(request_id: uuid.UUID) -> None:
    if settings.TASKS_EAGER and settings.IMAGE_PROVIDER != "kie":
        with Session(engine) as session:
            run_generation(session, request_id)
        return
    redis = await create_pool(RedisSettings.from_dsn(settings.REDIS_URL))
    await redis.enqueue_job(
        "run_generation_task",
        str(request_id),
        _job_id=f"studio:{request_id}",
        # Give the client time to show Cancel before any paid submission.
        _defer_by=5 if settings.IMAGE_PROVIDER == "kie" else None,
    )
    await redis.aclose()


async def publish_task(ctx: dict[str, Any], job_id: str) -> None:
    del ctx
    with Session(engine) as session:
        run_publish(session, uuid.UUID(job_id))


async def enqueue_publish(job_id: uuid.UUID) -> None:
    if settings.TASKS_EAGER:
        with Session(engine) as session:
            run_publish(session, job_id)
        return
    redis = await create_pool(RedisSettings.from_dsn(settings.REDIS_URL))
    await redis.enqueue_job("publish_task", str(job_id))
    await redis.aclose()


class WorkerSettings:
    functions = [func(run_generation_task, max_tries=200, keep_result=0), publish_task]
    cron_jobs = [
        cron(recover_tasks, minute=set(range(0, 60, 2))),
        cron(purge_expired_products_task, minute=0, run_at_startup=True),
    ]
    redis_settings = RedisSettings.from_dsn(settings.REDIS_URL)
