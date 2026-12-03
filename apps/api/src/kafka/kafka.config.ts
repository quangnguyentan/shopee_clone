import { ConfigService } from '@nestjs/config';
import type { KafkaConfig, SASLOptions } from 'kafkajs';

export type KafkaConnectionOptions = Pick<
  KafkaConfig,
  'brokers' | 'ssl' | 'sasl'
>;

const isLoopbackBroker = (broker: string) => {
  const bracketedHost = broker.match(/^\[([^\]]+)\]/)?.[1];
  const host = (bracketedHost ?? broker.split(':')[0]).toLowerCase();

  return (
    host === 'localhost' ||
    host === '::1' ||
    host === '127.0.0.1' ||
    host.startsWith('127.')
  );
};

export const getKafkaBrokers = (config: ConfigService): string[] => {
  if (config.get<string>('KAFKA_ENABLED')?.toLowerCase() === 'false') {
    return [];
  }

  const isProduction =
    config.get<string>('NODE_ENV') === 'production' ||
    config.get<string>('RENDER')?.toLowerCase() === 'true' ||
    Boolean(config.get<string>('RENDER_SERVICE_ID'));
  const configuredBrokers = config.get<string>('KAFKA_BROKERS');
  const brokerList =
    configuredBrokers ?? (isProduction ? '' : 'localhost:9092');
  const brokers = brokerList
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean);

  return isProduction
    ? brokers.filter((broker) => !isLoopbackBroker(broker))
    : brokers;
};

const normalizePem = (value: string | undefined) =>
  value?.replace(/\\n/g, '\n').trim();

export const getKafkaConnectionOptions = (
  config: ConfigService,
): KafkaConnectionOptions | null => {
  const brokers = getKafkaBrokers(config);
  if (brokers.length === 0) return null;

  const ca = normalizePem(config.get<string>('KAFKA_SSL_CA'));
  const cert = normalizePem(config.get<string>('KAFKA_SSL_CERT'));
  const key = normalizePem(config.get<string>('KAFKA_SSL_KEY'));
  const username = config.get<string>('KAFKA_SASL_USERNAME')?.trim();
  const password = config.get<string>('KAFKA_SASL_PASSWORD');
  const mechanism = config
    .get<string>('KAFKA_SASL_MECHANISM')
    ?.trim()
    .toLowerCase();
  const hasSaslConfig = Boolean(username || password || mechanism);

  if (Boolean(cert) !== Boolean(key)) {
    throw new Error('KAFKA_SSL_CERT and KAFKA_SSL_KEY must be configured together');
  }
  let sasl: SASLOptions | undefined;
  if (hasSaslConfig) {
    if (!username || !password) {
      throw new Error(
        'KAFKA_SASL_USERNAME and KAFKA_SASL_PASSWORD must both be configured',
      );
    }

    switch (mechanism || 'plain') {
      case 'plain':
        sasl = { mechanism: 'plain', username, password };
        break;
      case 'scram-sha-256':
        sasl = {
          mechanism: 'scram-sha-256',
          username,
          password,
        };
        break;
      case 'scram-sha-512':
        sasl = {
          mechanism: 'scram-sha-512',
          username,
          password,
        };
        break;
      default:
        throw new Error(
          'KAFKA_SASL_MECHANISM must be plain, scram-sha-256, or scram-sha-512',
        );
    }
  }

  const explicitlyDisabled =
    config.get<string>('KAFKA_SSL')?.toLowerCase() === 'false';
  const isAivenBroker = brokers.some((broker) =>
    broker.toLowerCase().includes('.aivencloud.com'),
  );
  if ((sasl || isAivenBroker) && explicitlyDisabled) {
    throw new Error('KAFKA_SSL must be enabled for this Kafka connection');
  }
  const sslEnabled =
    config.get<string>('KAFKA_SSL')?.toLowerCase() === 'true' ||
    isAivenBroker ||
    Boolean(ca || cert || key || sasl);

  return {
    brokers,
    ...(sslEnabled
      ? {
          ssl: {
            rejectUnauthorized: true,
            ...(ca ? { ca: [ca] } : {}),
            ...(cert ? { cert } : {}),
            ...(key ? { key } : {}),
          },
        }
      : {}),
    ...(sasl ? { sasl } : {}),
  };
};
