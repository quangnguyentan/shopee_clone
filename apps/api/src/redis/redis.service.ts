import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const INCREMENT_WITH_TTL = `
local value = redis.call('INCR', KEYS[1])
if value == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return value
`;

const MUTATE_CART = `
local operation = ARGV[1]
local variantId = ARGV[2]
local quantity = tonumber(ARGV[3])
local current = tonumber(redis.call('HGET', KEYS[1], variantId)) or 0

if operation == 'remove' then
  redis.call('HDEL', KEYS[1], variantId)
  return 0
end

local nextQuantity = quantity
if operation == 'add' then
  nextQuantity = current + quantity
elseif operation ~= 'set' then
  return redis.error_reply('Unsupported cart operation')
end

if nextQuantity <= 0 then
  return redis.error_reply('Cart quantity must be positive')
end

redis.call('HSET', KEYS[1], variantId, nextQuantity)
return nextQuantity
`;

const RESERVE_STOCK = `
local stock = tonumber(redis.call('GET', KEYS[1]))
local quantity = tonumber(ARGV[1])

if not stock then
  return -2
end
if quantity <= 0 then
  return redis.error_reply('Reservation quantity must be positive')
end
if stock < quantity then
  return -1
end

return redis.call('DECRBY', KEYS[1], quantity)
`;

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(config: ConfigService) {
    this.client = new Redis(
      config.get<string>('REDIS_URL') ?? 'redis://localhost:6379',
      {
        lazyConnect: true,
        connectTimeout: 1000,
        commandTimeout: 1000,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        retryStrategy: (attempt) => Math.min(attempt * 200, 2000),
      },
    );
    this.client.on('error', (error: Error) => {
      this.logger.warn(`Redis connection error: ${error.message}`);
    });
  }

  async getJson<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch (error) {
      this.logCacheFailure('read', key, error);
      return null;
    }
  }

  async setJson(key: string, value: unknown, ttlSeconds: number) {
    try {
      const serialized = JSON.stringify(value, (property, nestedValue) =>
        property === 'cart' ? undefined : nestedValue,
      );
      if (serialized === undefined) {
        throw new TypeError('Cache value is not JSON serializable');
      }
      await this.client.set(key, serialized, 'EX', ttlSeconds);
      return true;
    } catch (error) {
      this.logCacheFailure('write', key, error);
      return false;
    }
  }

  async delete(key: string) {
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      this.logCacheFailure('invalidate', key, error);
      return false;
    }
  }

  async incrementCounter(
    key: string,
    ttlSeconds: number,
  ): Promise<number | null> {
    try {
      const result = await this.client.eval(
        INCREMENT_WITH_TTL,
        1,
        key,
        String(ttlSeconds),
      );
      return Number(result);
    } catch (error) {
      this.logCacheFailure('increment', key, error);
      return null;
    }
  }

  async mutateCart(
    userId: number | string,
    variantId: number | string,
    operation: 'add' | 'set' | 'remove',
    quantity = 1,
  ): Promise<number> {
    if (
      operation !== 'remove' &&
      (!Number.isSafeInteger(quantity) || quantity <= 0)
    ) {
      throw new BadRequestException('Cart quantity must be a positive integer');
    }

    return Number(
      await this.client.eval(
        MUTATE_CART,
        1,
        `cart:${userId}`,
        operation,
        String(variantId),
        String(quantity),
      ),
    );
  }

  async reserveFlashSaleStock(
    campaignId: number | string,
    variantId: number | string,
    quantity: number,
  ): Promise<number> {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new BadRequestException(
        'Reservation quantity must be a positive integer',
      );
    }

    const key = `flashsale:stock:${campaignId}:${variantId}`;
    const result = Number(
      await this.client.eval(RESERVE_STOCK, 1, key, String(quantity)),
    );
    if (result === -1) {
      throw new BadRequestException('Insufficient flash sale stock');
    }
    if (result === -2) {
      throw new Error(`Flash sale stock is not initialized for ${key}`);
    }
    return result;
  }

  async onModuleDestroy() {
    this.client.disconnect();
  }

  private logCacheFailure(operation: string, key: string, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    this.logger.warn(`Redis cache ${operation} failed for ${key}: ${message}`);
  }
}
