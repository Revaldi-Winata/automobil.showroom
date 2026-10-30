import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import {
  TransmissionType,
  FuelType,
  VehicleStatus,
  VehicleConditionType,
  BpkbLegalStatus,
} from '@prisma/client';

export class VehicleQueryDto {
  @ApiPropertyOptional({ description: 'Filter ID Brand / Merek' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  brandId?: number;

  @ApiPropertyOptional({ description: 'Filter ID Model' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  modelId?: number;

  @ApiPropertyOptional({ description: 'Filter Kategori Kendaraan (SUV, MPV, Sedan, dll)' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ enum: TransmissionType, description: 'Filter Tipe Transmisi' })
  @IsEnum(TransmissionType)
  @IsOptional()
  transmission?: TransmissionType;

  @ApiPropertyOptional({ enum: FuelType, description: 'Filter Tipe Bahan Bakar' })
  @IsEnum(FuelType)
  @IsOptional()
  fuelType?: FuelType;

  @ApiPropertyOptional({
    enum: VehicleStatus,
    description: 'Filter Status Unit (Default AVAILABLE untuk publik, semua untuk staf)',
  })
  @IsEnum(VehicleStatus)
  @IsOptional()
  status?: VehicleStatus;

  @ApiPropertyOptional({
    enum: VehicleConditionType,
    description: 'Filter Kategori Kondisi (BRAND_NEW atau USED_CERTIFIED)',
  })
  @IsEnum(VehicleConditionType)
  @IsOptional()
  conditionType?: VehicleConditionType;

  @ApiPropertyOptional({
    description: 'Filter Klasifikasi Plat Ganjil / Genap (ODD / EVEN)',
  })
  @IsString()
  @IsOptional()
  platePolicy?: string;

  @ApiPropertyOptional({
    enum: BpkbLegalStatus,
    description: 'Filter Status Buku BPKB',
  })
  @IsEnum(BpkbLegalStatus)
  @IsOptional()
  bpkbStatus?: BpkbLegalStatus;

  @ApiPropertyOptional({ description: 'Filter Rentang Harga Minimum (IDR)' })
  @Type(() => Number)
  @IsOptional()
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Filter Rentang Harga Maksimum (IDR)' })
  @Type(() => Number)
  @IsOptional()
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Kata kunci pencarian (Model, Brand, Warna, Plat, atau VIN)' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ example: 1, description: 'Nomor halaman pagination' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ example: 12, description: 'Jumlah item per halaman' })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  limit?: number = 12;

  @ApiPropertyOptional({ example: 'price', description: 'Field acuan pengurutan' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ example: 'desc', enum: ['asc', 'desc'] })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
