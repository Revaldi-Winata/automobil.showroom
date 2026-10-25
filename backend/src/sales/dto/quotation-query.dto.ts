import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { QuotationStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk filter pencarian surat penawaran (Quotation).
 */
export class QuotationQueryDto {
  @ApiPropertyOptional({ description: 'Filter berdasarkan status penawaran', enum: QuotationStatus })
  @IsOptional()
  @IsEnum(QuotationStatus, { message: 'Status quotation tidak valid.' })
  status?: QuotationStatus;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID prospek (Lead)', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Lead ID harus berupa bilangan bulat.' })
  leadId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID unit fisik kendaraan', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  vehicleId?: number;

  @ApiPropertyOptional({ description: 'Halaman paginasi (default 1)', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Halaman harus berupa bilangan bulat.' })
  @Min(1, { message: 'Halaman minimal 1.' })
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Batas jumlah data per halaman (default 10, max 100)', example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Batas limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Batas minimal 1.' })
  @Max(100, { message: 'Batas maksimal 100.' })
  limit?: number = 10;
}
