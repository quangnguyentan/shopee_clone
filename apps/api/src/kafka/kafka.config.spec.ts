import { ConfigService } from '@nestjs/config';
import {
  getKafkaBrokers,
  getKafkaConnectionOptions,
} from './kafka.config';

const createConfig = (values: Record<string, string>) =>
  ({
    get: (key: string) => values[key],
  }) as unknown as ConfigService;

describe('getKafkaBrokers', () => {
  it('uses localhost only for local development when no broker is configured', () => {
    expect(getKafkaBrokers(createConfig({}))).toEqual(['localhost:9092']);
  });

  it('disables Kafka in production when no external broker is configured', () => {
    expect(getKafkaBrokers(createConfig({ NODE_ENV: 'production' }))).toEqual(
      [],
    );
  });

  it('rejects loopback brokers in production but keeps hosted brokers', () => {
    expect(
      getKafkaBrokers(
        createConfig({
          NODE_ENV: 'production',
          KAFKA_BROKERS: 'localhost:9092,broker.example.com:9092',
        }),
      ),
    ).toEqual(['broker.example.com:9092']);
  });

  it('allows Kafka to be explicitly disabled', () => {
    expect(
      getKafkaBrokers(
        createConfig({
          KAFKA_ENABLED: 'false',
          KAFKA_BROKERS: 'localhost:9092',
        }),
      ),
    ).toEqual([]);
  });

  it('builds a TLS and SASL connection for an Aiven broker', () => {
    expect(
      getKafkaConnectionOptions(
        createConfig({
          NODE_ENV: 'production',
          KAFKA_BROKERS: 'service.aivencloud.com:12345',
          KAFKA_SASL_MECHANISM: 'plain',
          KAFKA_SASL_USERNAME: 'service-user',
          KAFKA_SASL_PASSWORD: 'test-password',
          KAFKA_SSL_CA: '-----BEGIN CERTIFICATE-----\\nCA\\n-----END CERTIFICATE-----',
        }),
      ),
    ).toEqual({
      brokers: ['service.aivencloud.com:12345'],
      ssl: {
        rejectUnauthorized: true,
        ca: ['-----BEGIN CERTIFICATE-----\nCA\n-----END CERTIFICATE-----'],
      },
      sasl: {
        mechanism: 'plain',
        username: 'service-user',
        password: 'test-password',
      },
    });
  });

  it('requires both SASL credentials when either is provided', () => {
    expect(() =>
      getKafkaConnectionOptions(
        createConfig({
          KAFKA_BROKERS: 'service.aivencloud.com:12345',
          KAFKA_SASL_USERNAME: 'service-user',
        }),
      ),
    ).toThrow('KAFKA_SASL_USERNAME and KAFKA_SASL_PASSWORD must both be configured');
  });
});
