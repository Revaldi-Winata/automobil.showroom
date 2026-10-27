import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';

/**
 * DTO query untuk filter dan pencarian suku cadang bengkel.
 */
export class SparePartQueryDto {
  @ApiPropertyOptional({
    description: 'Kata kunci pencarian nama atau partNumber',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID kategori suku cadang',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    description: 'Filter hanya suku cadang dengan stok menipis (stockQuantity <= minStockThreshold)',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  lowStockOnly?: boolean;
}
