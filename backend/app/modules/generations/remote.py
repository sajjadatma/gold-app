import time
from typing import Any

import httpx
from sqlmodel import Session

from app.core.config import settings
from app.providers import kie

from .models import GenerationRequest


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
        save_state(session, request, sent=True)
        task = kie.submit(
            request.model or "",
            prompt,
            sources,
            request.aspect_ratio,
            job["resolution"],
        )
        session.refresh(request, with_for_update=True)
        save_state(session, request, task=task)
        return None
    try:
        result = kie.poll(job["task"])
        if isinstance(result, int):
            save_state(session, request, progress=max(result, job.get("progress", 0)))
            return None
        return result
    except kie.Busy, httpx.TransportError:
        return None
    except kie.KieError as exc:
        if str(exc) == "unavailable":
            return None
        raise
