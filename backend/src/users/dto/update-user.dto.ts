import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength, IsBoolean } from 'class-validator';
import { UserRole } from '@prisma/client';

/**
 * Data Transfer Object untuk pembaruan profil atau status staf oleh Administrator.
 */
export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Rian Pratama Wijaya', description: 'Pembaruan nama lengkap' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ example: '+628198765432', description: 'Pembaruan nomor telepon' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ enum: UserRole, example: UserRole.SALES_MANAGER, description: 'Promosi / perubahan peran' })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @ApiPropertyOptional({ example: false, description: 'Soft-deactivation (true: aktif, false: nonaktif)' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'NewSecret123!', description: 'Reset kata sandi pengguna (opsional)' })
  @IsString()
  @MinLength(8)
  @IsOptional()
  password?: string;
}
