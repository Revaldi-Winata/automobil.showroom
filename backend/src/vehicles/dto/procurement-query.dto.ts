import { IsEnum, IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ProcurementStage,
  ProcurementType,
  VehicleConditionType,
} from '@prisma/client';
import { Type } from 'class-transformer';

/**
 * Parameter filter pencarian antrean pengadaan unit masuk.
 */
export class ProcurementQueryDto {
  @ApiPropertyOptional({
    enum: ProcurementStage,
    description: 'Filter berdasarkan status tahapan (stage) pengadaan',
  })
  @IsOptional()
  @IsEnum(ProcurementStage)
  stage?: ProcurementStage;

  @ApiPropertyOptional({
    enum: ProcurementType,
    description: 'Filter berdasarkan sumber asal pengadaan',
  })
  @IsOptional()
  @IsEnum(ProcurementType)
  procurementType?: ProcurementType;

  @ApiPropertyOptional({
    enum: VehicleConditionType,
    description: 'Filter berdasarkan tipe kondisi (BRAND_NEW atau USED_CERTIFIED)',
  })
  @IsOptional()
  @IsEnum(VehicleConditionType)
  conditionType?: VehicleConditionType;

  @ApiPropertyOptional({
    description: 'Kata kunci pencarian (Nomor Tiket, VIN, No Mesin, Nama Penjual/Vendor, Plat)',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
