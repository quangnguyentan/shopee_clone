import asyncio
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI

from app.api.router import api_router
from app.core.config import get_settings
from app.core.database import dispose_engine
from app.core.kafka import start_product_update_consumer


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    consumer_task: asyncio.Task[None] | None = None
    if get_settings().kafka_brokers.strip():
        consumer_task = await start_product_update_consumer()
    try:
        yield
    finally:
        if consumer_task is not None:
            consumer_task.cancel()
            try:
                await consumer_task
            except asyncio.CancelledError:
                pass
        dispose_engine()


app = FastAPI(
    title="Shopee Clone Recommendation Service",
    lifespan=lifespan,
)
app.include_router(api_router)
