import time
from typing import Any

import httpx
from sqlmodel import Session

from app.core.config import settings
from app.providers import kie

from .models import GenerationRequest
from .pricing import seedream_credits


def save_state(session: Session, request: GenerationRequest, **changes: Any) -> None:
    p = request.parameters_json
    request.parameters_json = {**p, "_job": {**p.get("_job", {}), **changes}}
    session.add(request)
    session.commit()


def remote_step(
    session: Session, request: GenerationRequest, prompt: str, sources: list[bytes]
) -> bytes | None:
    job = request.parameters_json["_job"]
    if time.time() - job["started"] > settings.KIE_TIMEOUT_SECONDS:
        raise kie.KieError("timeout")
    if not job.get("task"):
        if job.get("sent"):
            raise kie.KieError("unknown submission")
        if request.model == kie.SEEDREAM:
            estimate = seedream_credits(job["resolution"], len(sources))
            account = kie.balance()
            if not account["available"] or account["balance"] < estimate:
                raise kie.KieError("insufficient Seedream balance")
            request.parameters_json = {
                **request.parameters_json,
                "_job": {**job, "estimated": estimate},
            }
        # Uploading references is not a billable submission. Release the row
        # while uploading and claim the paid POST once, under lock, afterwards.
        session.commit()

        def claim() -> bool:
            session.refresh(request, with_for_update=True)
            current = request.parameters_json["_job"]
            if (
                request.status != "processing"
                or current.get("sent")
                or current.get("task")
                or current.get("started") != job["started"]
                or current.get("index") != job.get("index")
            ):
                return False
            save_state(session, request, sent=True)
            return True

        task = kie.submit(
            request.model or "",
            prompt,
            sources,
            request.aspect_ratio,
            job["resolution"],
            before_submit=claim,
        )
        if task is None:
            return None
        session.refresh(request, with_for_update=True)
        save_state(session, request, task=task)
        return None
    # Release the row during provider I/O. Ignore results from stale attempts.
    session.commit()
    try:
        result = kie.poll(job["task"])
        session.refresh(request, with_for_update=True)
        if (
            request.status != "processing"
            or request.parameters_json["_job"].get("task") != job["task"]
        ):
            return None
        if isinstance(result, int):
            save_state(session, request, progress=max(result, job.get("progress", 0)))
            return None
        if result is not None:
            # Publish the download milestone before validation and storage.
            save_state(session, request, finalizing=True)
            session.refresh(request, with_for_update=True)
            if (
                request.status != "processing"
                or request.parameters_json["_job"].get("task") != job["task"]
            ):
                return None
        return result
    except kie.Busy, httpx.TransportError:
        return None
    except kie.KieError as exc:
        if str(exc) == "unavailable":
            return None
        raise
