import {
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TransmissionType } from '@prisma/client';

/**
 * Data Transfer Object untuk pendaftaran preferensi mobil impian konsumen (Wishlist Matching).
 */
export class CreateWishlistDto {
  @ApiProperty({ description: 'ID master pelanggan', example: 1 })
  @IsNotEmpty({ message: 'Customer ID wajib diisi.' })
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId: number;

  @ApiPropertyOptional({ description: 'ID merek kendaraan yang diincar', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Brand ID harus berupa bilangan bulat.' })
  desiredBrandId?: number;

  @ApiPropertyOptional({ description: 'ID model kendaraan yang diincar', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Model ID harus berupa bilangan bulat.' })
  desiredModelId?: number;

  @ApiPropertyOptional({ description: 'Tahun pembuatan minimal yang diinginkan', example: 2021 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tahun minimal harus berupa bilangan bulat.' })
  @Min(2000, { message: 'Tahun minimal tidak valid.' })
  desiredYearMin?: number;

  @ApiPropertyOptional({ description: 'Tahun pembuatan maksimal yang diinginkan', example: 2024 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tahun maksimal harus berupa bilangan bulat.' })
  @Max(2030, { message: 'Tahun maksimal tidak valid.' })
  desiredYearMax?: number;

  @ApiPropertyOptional({ description: 'Warna bodi yang diminati', example: 'Hitam' })
  @IsOptional()
  @IsString({ message: 'Warna harus berupa teks.' })
  desiredColor?: string;

  @ApiPropertyOptional({ description: 'Tipe transmisi kendaraan', enum: TransmissionType })
  @IsOptional()
  @IsEnum(TransmissionType, { message: 'Tipe transmisi tidak valid.' })
  desiredTransmission?: TransmissionType;

  @ApiPropertyOptional({ description: 'Batas anggaran maksimal (IDR)', example: 550000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Maksimal anggaran harus berupa angka.' })
  @Min(0, { message: 'Maksimal anggaran tidak boleh bernilai negatif.' })
  maxBudget?: number;

  @ApiPropertyOptional({ description: 'Catatan tambahan kriteria mobil', example: 'Harus plat genap Jakarta' })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
