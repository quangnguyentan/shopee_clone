import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Matches, MinLength, IsString } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: 'Email address associated with the account.' })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Six-digit code sent to the account email.',
    example: '123456',
  })
  @IsString()
  @Matches(/^\d{6}$/)
  otp: string;

  @ApiProperty({
    description: 'New password (at least 8 characters).',
    minLength: 8,
    format: 'password',
  })
  @IsString()
  @MinLength(8)
  newPassword: string;
}
