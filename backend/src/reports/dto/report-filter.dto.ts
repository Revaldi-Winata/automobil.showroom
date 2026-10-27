import { IsOptional, IsString, IsNumber, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk filter pencarian laporan operasional dan eksekutif.
 * Mendukung filter rentang tanggal, status, entitas relasi, dan format ekspor.
 */
export class ReportFilterDto {
  @ApiPropertyOptional({ description: 'Tanggal awal filter (YYYY-MM-DD atau ISO string)' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Tanggal akhir filter (YYYY-MM-DD atau ISO string)' })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter status entitas (spesifik per domain laporan)' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: 'Filter ID Brand kendaraan' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  brandId?: number;

  @ApiPropertyOptional({ description: 'Filter ID Model kendaraan' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  modelId?: number;

  @ApiPropertyOptional({ description: 'Filter ID Pelanggan (Customer)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  customerId?: number;

  @ApiPropertyOptional({ description: 'Filter ID Staf Sales yang ditugaskan' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  salesRepId?: number;

  @ApiPropertyOptional({ description: 'Format respon (json atau csv)', enum: ['json', 'csv'] })
  @IsOptional()
  @IsIn(['json', 'csv'])
  format?: 'json' | 'csv' = 'json';

  @ApiPropertyOptional({ description: 'Nomor halaman untuk paginasi data' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Batas jumlah record per halaman' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 50;
}
