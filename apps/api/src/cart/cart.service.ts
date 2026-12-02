import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from '@/cart-item/entities/cart-item.entity';
import { Repository } from 'typeorm';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ProductVariant } from '@/product-variant/entities/product-variant.entity';
import { RedisService } from '@/redis/redis.service';

@Injectable()
export class CartService {
  private readonly cacheTtlSeconds = 3;

  constructor(
    @InjectRepository(Cart)
    private readonly cartRepo: Repository<Cart>,

    @InjectRepository(CartItem)
    private readonly itemRepo: Repository<CartItem>,

    @InjectRepository(ProductVariant)
    private readonly variantRepo: Repository<ProductVariant>,
    private readonly redisService: RedisService,
  ) {}

  async getMyCart(userId: number) {
    const cacheKey = this.getCartCacheKey(userId);
    const cachedCart = await this.redisService.getJson(cacheKey);
    if (cachedCart) return cachedCart;

    const cart = await this.cartRepo.findOne({
      where: { user: { id: userId } } as any,
      relations: [
        'items',
        'items.product_variant',
        'items.product_variant.product',
        'items.product_variant.product.images',
        'items.product_variant.product.shop',
        'items.product_variant.attributes',
        'items.product_variant.attributes.attribute',
        'items.product_variant.attributes.value',
      ],
    });
    if (cart) {
      await this.redisService.setJson(cacheKey, cart, this.cacheTtlSeconds);
    }
    return cart;
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const variant = await this.variantRepo.findOne({
      where: { id: String(dto.variant_id) },
      relations: ['product'],
    });
    if (!variant || !variant.product || variant.product.status !== 'active') {
      throw new NotFoundException('Product variant not found');
    }

    let cart = await this.cartRepo.findOne({
      where: { user: { id: String(userId) } },
      select: { id: true },
    });

    if (!cart) {
      cart = await this.cartRepo.save({
        user: { id: String(userId) },
      });
    }

    const existedItem = await this.itemRepo.findOne({
      where: {
        cart: { id: cart.id },
        product_variant: { id: String(dto.variant_id) },
      },
    });

    if (existedItem) {
      if (existedItem.quantity + dto.quantity > variant.stock) {
        throw new BadRequestException(
          'Requested quantity exceeds available stock',
        );
      }
      existedItem.quantity += dto.quantity;
      const savedItem = await this.itemRepo.save(existedItem);
      await this.invalidateCartCache(userId);
      return {
        id: savedItem.id,
        quantity: savedItem.quantity,
        cartId: cart.id,
      };
    }

    if (dto.quantity > variant.stock) {
      throw new BadRequestException(
        'Requested quantity exceeds available stock',
      );
    }

    const savedItem = await this.itemRepo.save({
      cart: { id: cart.id } as any,
      product_variant: { id: dto.variant_id } as any,
      quantity: dto.quantity,
    });
    await this.invalidateCartCache(userId);
    return {
      id: savedItem.id,
      quantity: savedItem.quantity,
      cartId: cart.id,
    };
  }

  async removeItem(itemId: number, userId: number) {
    const item = await this.itemRepo.findOne({
      where: { id: itemId },
      relations: ['cart', 'cart.user'],
    });

    if (!item) {
      await this.invalidateCartCache(userId);
      return { success: true };
    }
    if (item.cart?.user?.id !== String(userId)) {
      throw new ForbiddenException('Not allowed');
    }

    await this.itemRepo.delete(itemId);
    await this.invalidateCartCache(userId);
    return { success: true };
  }

  async updateItem(itemId: number, userId: number, dto: UpdateCartItemDto) {
    const item = await this.itemRepo.findOne({
      where: { id: itemId },
      relations: ['cart', 'cart.user', 'product_variant'],
    });
    if (!item || item.cart?.user?.id !== String(userId)) {
      throw new NotFoundException('Cart item not found');
    }

    const variant = await this.variantRepo.findOne({
      where: { id: String(item.product_variant.id) },
      relations: ['product'],
    });
    if (!variant || variant.product?.status !== 'active') {
      throw new NotFoundException('Product variant not found');
    }
    if (dto.quantity > variant.stock) {
      throw new BadRequestException(
        'Requested quantity exceeds available stock',
      );
    }

    item.quantity = dto.quantity;
    await this.itemRepo.save(item);
    await this.invalidateCartCache(userId);
    return { id: item.id, quantity: item.quantity };
  }

  private getCartCacheKey(userId: number) {
    return `cart:view:${userId}`;
  }

  private invalidateCartCache(userId: number) {
    return this.redisService.delete(this.getCartCacheKey(userId));
  }
}
