import { KafkaEventPublisher } from './kafka-event-publisher.service';

describe('KafkaEventPublisher without a broker', () => {
  it('does not attempt to publish when Kafka is disabled', async () => {
    const publisher = new KafkaEventPublisher(null);

    await expect(
      publisher.emit('shopee.products.updated', { productId: 'product-id' }),
    ).resolves.toBeUndefined();
  });
});
