import { Global, Module } from '@nestjs/common';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Partitioners } from 'kafkajs';
import { KafkaEventPublisher } from './kafka-event-publisher.service';
import { getKafkaConnectionOptions } from './kafka.config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'KAFKA_PRODUCER',
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const clientOptions = getKafkaConnectionOptions(config);
        if (!clientOptions) return null;

        return ClientProxyFactory.create({
          transport: Transport.KAFKA,
          options: {
            producerOnlyMode: true,
            producer: {
              createPartitioner: Partitioners.LegacyPartitioner,
            },
            client: {
              clientId: 'shopee-api-producer',
              ...clientOptions,
            },
          },
        });
      },
    },
    KafkaEventPublisher,
  ],
  exports: [KafkaEventPublisher],
})
export class KafkaModule {}
