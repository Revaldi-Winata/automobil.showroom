import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

/**
 * Data Transfer Object untuk registrasi mandiri akun pelanggan (Customer Self-Registration).
 */
export class RegisterCustomerDto {
  @ApiProperty({ example: 'Budi Santoso', description: 'Nama lengkap pelanggan' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'budi@gmail.com', description: 'Alamat email aktif' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Password123!', description: 'Password minimal 8 karakter' })
  @IsString()
  @MinLength(8, { message: 'Password harus memiliki panjang minimal 8 karakter' })
  password: string;

  @ApiProperty({ example: '081234567890', description: 'Nomor telepon / WhatsApp aktif' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: '3171012345670001', description: 'Nomor Identitas KTP / NIK (Opsional saat registrasi awal)' })
  @IsString()
  @IsOptional()
  identityNumber?: string;

  @ApiPropertyOptional({ example: 'Jl. Sudirman No. 12', description: 'Alamat domisili pelanggan' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ example: 'Jakarta Selatan', description: 'Kota domisili pelanggan' })
  @IsString()
  @IsOptional()
  city?: string;
}
