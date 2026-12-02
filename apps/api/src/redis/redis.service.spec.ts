import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { RedisService } from './redis.service';

jest.mock('ioredis', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    eval: jest.fn(),
    on: jest.fn(),
    disconnect: jest.fn(),
  })),
}));

describe('RedisService', () => {
  let service: RedisService;
  let mockRedisClient: {
    get: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
    eval: jest.Mock;
    on: jest.Mock;
    disconnect: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RedisService({
      get: jest.fn().mockReturnValue('redis://localhost:6379'),
    } as unknown as ConfigService);
    mockRedisClient = (Redis as unknown as jest.Mock).mock.results[0]
      .value as typeof mockRedisClient;
  });

  it('uses an atomic increment script with a TTL', async () => {
    mockRedisClient.eval.mockResolvedValue(4);

    await expect(
      service.incrementCounter('view_count:42:20260115', 86400),
    ).resolves.toBe(4);

    expect(mockRedisClient.eval).toHaveBeenCalledWith(
      expect.stringContaining("redis.call('INCR', KEYS[1])"),
      1,
      'view_count:42:20260115',
      '86400',
    );
  });

  it('fails closed when flash-sale stock is insufficient', async () => {
    mockRedisClient.eval.mockResolvedValue(-1);

    await expect(
      service.reserveFlashSaleStock(5, 42, 2),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('uses a single Lua evaluation for cart updates', async () => {
    mockRedisClient.eval.mockResolvedValue(3);

    await expect(service.mutateCart(7, 42, 'add', 2)).resolves.toBe(3);

    expect(mockRedisClient.eval).toHaveBeenCalledWith(
      expect.stringContaining(
        "redis.call('HSET', KEYS[1], variantId, nextQuantity)",
      ),
      1,
      'cart:7',
      'add',
      '42',
      '2',
    );
  });

  it('rejects invalid cart quantities before calling Redis', async () => {
    await expect(service.mutateCart(7, 42, 'set', 0)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(mockRedisClient.eval).not.toHaveBeenCalled();
  });

  it('falls back on cache reads when Redis is unavailable', async () => {
    mockRedisClient.get.mockRejectedValue(new Error('connection refused'));

    await expect(service.getJson('cart:view:7')).resolves.toBeNull();
  });
});
