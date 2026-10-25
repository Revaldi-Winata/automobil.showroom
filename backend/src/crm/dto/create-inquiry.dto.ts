import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
  IsNumber,
  IsInt,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { LeadSource } from '@prisma/client';

/**
 * Data Transfer Object untuk penerimaan formulir Inquiry prospek publik
 * melalui landing page atau katalog showroom.
 */
export class CreateInquiryDto {
  @ApiProperty({ description: 'Nama lengkap pelanggan prospek', example: 'Budi Santoso' })
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @IsString({ message: 'Nama lengkap harus berupa teks.' })
  fullName: string;

  @ApiProperty({ description: 'Nomor telepon WhatsApp aktif', example: '081234567890' })
  @IsNotEmpty({ message: 'Nomor telepon wajib diisi.' })
  @IsString({ message: 'Nomor telepon harus berupa teks.' })
  phone: string;

  @ApiPropertyOptional({ description: 'Alamat email pelanggan', example: 'budi@gmail.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Format alamat email tidak valid.' })
  email?: string;

  @ApiProperty({ description: 'Catatan pesan atau pertanyaan inquiry', example: 'Apakah unit Toyota Zenix Q Hybrid ready stock warna hitam?' })
  @IsNotEmpty({ message: 'Pesan inquiry wajib diisi.' })
  @IsString({ message: 'Pesan inquiry harus berupa teks.' })
  inquiryNotes: string;

  @ApiPropertyOptional({ description: 'ID unit fisik kendaraan yang diminati (jika dari halaman katalog)', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  vehicleId?: number;

  @ApiPropertyOptional({ description: 'Kanal asal prospek (LeadSource)', enum: LeadSource, default: LeadSource.WEBSITE_CATALOG })
  @IsOptional()
  @IsEnum(LeadSource, { message: 'Kanal asal prospek tidak valid.' })
  source?: LeadSource;

  @ApiPropertyOptional({ description: 'Estimasi batas anggaran (budget range) pelanggan dalam Rupiah', example: 500000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Budget range harus berupa angka.' })
  @Min(0, { message: 'Budget range tidak boleh negatif.' })
  budgetRange?: number;

  @ApiPropertyOptional({ description: 'ID pelanggan jika inquiry diajukan oleh user yang terdaftar', example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiPropertyOptional({ description: 'Catatan tambahan latar belakang inquiry', example: 'Pelanggan ingin konsultasi trade-in' })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
