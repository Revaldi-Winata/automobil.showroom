import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength, IsBoolean } from 'class-validator';
import { UserRole } from '@prisma/client';

/**
 * Data Transfer Object untuk pembuatan akun staf backoffice oleh Administrator.
 */
export class CreateUserDto {
  @ApiProperty({ example: 'Rian Pratama', description: 'Nama lengkap staf' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'rian.sales@automobil.com', description: 'Alamat email korporat/staf' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Password123!', description: 'Password akun (minimal 8 karakter)' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: '+628123456789', description: 'Nomor kontak/telepon staf' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ enum: UserRole, example: UserRole.SALES, description: 'Peran operasional sistem (RBAC)' })
  @IsEnum(UserRole)
  @IsNotEmpty()
  role: UserRole;

  @ApiPropertyOptional({ example: true, description: 'Status keaktifan akun pengguna' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
