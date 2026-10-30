import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEmail,
  IsInt,
  IsNumber,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { LeadSource } from '@prisma/client';

/**
 * Data Transfer Object untuk pendaftaran kilat tamu showroom (+ Tamu Showroom).
 * Memungkinkan Sales Counter menginput tamu walk-in dalam 30 detik tanpa membuat profil pelanggan terpisah.
 */
export class QuickWalkInLeadDto {
  @ApiProperty({ description: 'Nama lengkap calon pembeli', example: 'Hendra Wijaya' })
  @IsNotEmpty({ message: 'Nama lengkap calon pembeli wajib diisi.' })
  @IsString({ message: 'Nama harus berupa teks.' })
  fullName: string;

  @ApiProperty({ description: 'Nomor telepon WhatsApp aktif', example: '081298765432' })
  @IsNotEmpty({ message: 'Nomor WhatsApp wajib diisi.' })
  @IsString({ message: 'Nomor WhatsApp harus berupa teks.' })
  phone: string;

  @ApiPropertyOptional({ description: 'Alamat email pelanggan', example: 'hendra@gmail.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Format alamat email tidak valid.' })
  email?: string;

  @ApiPropertyOptional({ description: 'Pekerjaan konsumen (krusial untuk asesmen leasing)', example: 'Wiraswasta F&B' })
  @IsOptional()
  @IsString({ message: 'Pekerjaan harus berupa teks.' })
  occupation?: string;

  @ApiPropertyOptional({ description: 'ID unit fisik kendaraan di showroom yang diminati', example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  interestedVehicleId?: number;

  @ApiPropertyOptional({ description: 'Estimasi anggaran belanja (IDR)', example: 550000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Budget harus berupa angka.' })
  @Min(0, { message: 'Budget tidak boleh bernilai negatif.' })
  budgetRange?: number;

  @ApiPropertyOptional({ description: 'Skor prioritas prospek (1: Cold, 2: Warm, 3: Hot Deal)', example: 2, default: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Priority score harus berupa bilangan bulat.' })
  @Min(1)
  @Max(3)
  priorityScore?: number = 2;

  @ApiPropertyOptional({ description: 'Saluran asal tamu', enum: LeadSource, default: LeadSource.WALK_IN })
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource = LeadSource.WALK_IN;

  @ApiPropertyOptional({ description: 'Catatan pembicaraan saat melihat unit di lantai pameran' })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
