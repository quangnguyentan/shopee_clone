import { Global, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Partitioners } from 'kafkajs';
import { KafkaEventPublisher } from './kafka-event-publisher.service';

const getKafkaBrokers = (config: ConfigService) => {
  const brokers = (config.get<string>('KAFKA_BROKERS') ?? 'localhost:9092')
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean);

  if (brokers.length === 0) {
    throw new Error('KAFKA_BROKERS must contain at least one broker');
  }
  return brokers;
};

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'KAFKA_PRODUCER',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            producerOnlyMode: true,
            producer: {
              createPartitioner: Partitioners.LegacyPartitioner,
            },
            client: {
              clientId: 'shopee-api-producer',
              brokers: getKafkaBrokers(config),
            },
          },
        }),
      },
    ]),
  ],
  providers: [KafkaEventPublisher],
  exports: [KafkaEventPublisher],
})
export class KafkaModule {}
