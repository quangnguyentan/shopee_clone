import asyncio
import logging
import os
import socket

from aiokafka import AIOKafkaConsumer

from app.api.dependencies import get_recommendation_service
from app.core.config import get_settings

logger = logging.getLogger(__name__)
PRODUCT_UPDATED_TOPIC = "shopee.products.updated"


async def consume_product_updates(consumer: AIOKafkaConsumer) -> None:
    try:
        async for message in consumer:
            get_recommendation_service().invalidate_cache()
            logger.info(
                "Invalidated recommendation catalog cache after %s event",
                message.topic,
            )
    finally:
        await consumer.stop()


async def start_product_update_consumer() -> asyncio.Task[None]:
    settings = get_settings()
    brokers = [
        broker.strip()
        for broker in settings.kafka_brokers.split(",")
        if broker.strip()
    ]
    consumer = AIOKafkaConsumer(
        PRODUCT_UPDATED_TOPIC,
        bootstrap_servers=brokers,
        group_id=f"shopee-recommendation-cache-{socket.gethostname()}-{os.getpid()}",
    )
    await consumer.start()
    return asyncio.create_task(consume_product_updates(consumer))
