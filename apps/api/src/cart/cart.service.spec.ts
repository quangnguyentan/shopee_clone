import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from '@/cart-item/entities/cart-item.entity';
import { ProductVariant } from '@/product-variant/entities/product-variant.entity';
import { RedisService } from '@/redis/redis.service';
import { CartService } from './cart.service';

const createRedisService = () => ({
  getJson: jest.fn().mockResolvedValue(null),
  setJson: jest.fn().mockResolvedValue(true),
  delete: jest.fn().mockResolvedValue(true),
});

describe('CartService stock validation', () => {
  const createService = (
    itemRepo: Record<string, jest.Mock>,
    variantRepo: Record<string, jest.Mock>,
  ) =>
    new CartService(
      { findOne: jest.fn(), save: jest.fn() } as unknown as Repository<Cart>,
      itemRepo as unknown as Repository<CartItem>,
      variantRepo as unknown as Repository<ProductVariant>,
      createRedisService() as unknown as RedisService,
    );

  it('rejects adding more units than a product variant has in stock', async () => {
    const cartRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 1 }),
    };
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn(),
    };
    const variantRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: '10',
        stock: 2,
        product: { status: 'active' },
      }),
    };
    const service = new CartService(
      cartRepo as unknown as Repository<Cart>,
      itemRepo as unknown as Repository<CartItem>,
      variantRepo as unknown as Repository<ProductVariant>,
      createRedisService() as unknown as RedisService,
    );

    await expect(
      service.addItem(7, { variant_id: 10, quantity: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(itemRepo.save).not.toHaveBeenCalled();
  });

  it('adds an item without loading the complete cart and returns its updated quantity', async () => {
    const cartRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 3 }),
    };
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 13, quantity: 1 }),
      save: jest.fn().mockImplementation((item) => Promise.resolve(item)),
    };
    const variantRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: '10',
        stock: 5,
        product: { status: 'active' },
      }),
    };
    const redisService = createRedisService();
    const service = new CartService(
      cartRepo as unknown as Repository<Cart>,
      itemRepo as unknown as Repository<CartItem>,
      variantRepo as unknown as Repository<ProductVariant>,
      redisService as unknown as RedisService,
    );

    await expect(
      service.addItem(7, { variant_id: 10, quantity: 2 }),
    ).resolves.toEqual({ id: 13, quantity: 3, cartId: 3 });
    expect(cartRepo.findOne).toHaveBeenCalledWith({
      where: { user: { id: '7' } },
      select: { id: true },
    });
    expect(redisService.delete).toHaveBeenCalledWith('cart:view:7');
  });

  it('updates the quantity for an item owned by the buyer', async () => {
    const item = {
      id: 2,
      quantity: 1,
      cart: { user: { id: '7' } },
      product_variant: { id: '10' },
    };
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue(item),
      save: jest.fn().mockImplementation((value) => value),
    };
    const variantRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: '10',
        stock: 3,
        product: { status: 'active' },
      }),
    };
    const service = createService(itemRepo, variantRepo);

    await expect(service.updateItem(2, 7, { quantity: 3 })).resolves.toEqual({
      id: 2,
      quantity: 3,
    });
    expect(itemRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: 3 }),
    );
  });

  it('does not update a cart item owned by another user', async () => {
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 2,
        cart: { user: { id: '8' } },
      }),
      save: jest.fn(),
    };
    const variantRepo = { findOne: jest.fn() };
    const service = createService(itemRepo, variantRepo);

    await expect(
      service.updateItem(2, 7, { quantity: 2 }),
    ).rejects.toMatchObject({ status: 404 });
    expect(variantRepo.findOne).not.toHaveBeenCalled();
    expect(itemRepo.save).not.toHaveBeenCalled();
  });

  it('treats deleting an already-removed cart item as successful', async () => {
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      delete: jest.fn(),
    };
    const service = createService(itemRepo, { findOne: jest.fn() });

    await expect(service.removeItem(13, 7)).resolves.toEqual({
      success: true,
    });
    expect(itemRepo.delete).not.toHaveBeenCalled();
  });

  it('keeps repeated DELETE requests successful after the first removal', async () => {
    const itemRepo = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce({
          id: 13,
          cart: { user: { id: '7' } },
        })
        .mockResolvedValueOnce(null),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const service = createService(itemRepo, { findOne: jest.fn() });

    await expect(service.removeItem(13, 7)).resolves.toEqual({
      success: true,
    });
    await expect(service.removeItem(13, 7)).resolves.toEqual({
      success: true,
    });
    expect(itemRepo.delete).toHaveBeenCalledTimes(1);
  });

  it('serves a cached cart without querying PostgreSQL', async () => {
    const cachedCart = { id: 3, items: [] };
    const cartRepo = { findOne: jest.fn() };
    const redisService = {
      ...createRedisService(),
      getJson: jest.fn().mockResolvedValue(cachedCart),
    };
    const service = new CartService(
      cartRepo as unknown as Repository<Cart>,
      {} as unknown as Repository<CartItem>,
      {} as unknown as Repository<ProductVariant>,
      redisService as unknown as RedisService,
    );

    await expect(service.getMyCart(7)).resolves.toBe(cachedCart);
    expect(cartRepo.findOne).not.toHaveBeenCalled();
  });

  it('does not allow deleting another buyer cart item', async () => {
    const itemRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: 13,
        cart: { user: { id: '8' } },
      }),
      delete: jest.fn(),
    };
    const service = createService(itemRepo, { findOne: jest.fn() });

    await expect(service.removeItem(13, 7)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(itemRepo.delete).not.toHaveBeenCalled();
  });
});
