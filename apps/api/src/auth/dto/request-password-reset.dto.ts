import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestPasswordResetDto {
  @ApiProperty({
    description: 'Email address associated with the buyer account.',
    example: 'buyer@example.com',
  })
  @IsEmail()
  email: string;
}
