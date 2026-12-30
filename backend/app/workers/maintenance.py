"""Run product retention from the worker or a local scheduled task."""

import asyncio
import logging
from typing import Any

from sqlmodel import Session

from app.core.db import engine
from app.modules.products.retention import purge_expired_products

logger = logging.getLogger(__name__)


def run_product_retention() -> int:
    with Session(engine) as session:
        count = purge_expired_products(session)
    logger.info("Permanently deleted %d expired products", count)
    return count


async def purge_expired_products_task(ctx: dict[str, Any]) -> None:
    del ctx
    await asyncio.to_thread(run_product_retention)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_product_retention()
