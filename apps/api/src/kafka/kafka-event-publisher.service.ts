import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class KafkaEventPublisher {
  constructor(
    @Inject('KAFKA_PRODUCER')
    private readonly client: ClientProxy,
  ) {}

  async emit<T>(topic: string, payload: T): Promise<void> {
    await firstValueFrom(this.client.emit(topic, payload));
  }
}
