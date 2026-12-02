import { PartialType } from '@nestjs/mapped-types';
import { CreateCartItemDto } from './create-cart-item.dto';

export class UpdateManagedCartItemDto extends PartialType(CreateCartItemDto) {}
