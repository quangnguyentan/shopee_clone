import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class KafkaEventPublisher {
  private readonly logger = new Logger(KafkaEventPublisher.name);

  constructor(
    @Inject('KAFKA_PRODUCER')
    private client: ClientProxy | null,
  ) {
    if (!client) {
      this.logger.warn(
        'Kafka is disabled: configure KAFKA_BROKERS to publish events.',
      );
    }
  }

  disable() {
    if (!this.client) return;

    this.client = null;
    this.logger.warn(
      'Kafka is unavailable; event publishing is disabled until the API restarts.',
    );
  }

  async emit<T>(topic: string, payload: T): Promise<void> {
    if (!this.client) return;

    await firstValueFrom(this.client.emit(topic, payload));
  }
}
