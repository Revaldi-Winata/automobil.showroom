import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { SalesOrderStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk filter pencarian surat pesanan kendaraan (Sales Order).
 */
export class SalesOrderQueryDto {
  @ApiPropertyOptional({ description: 'Filter berdasarkan status pesanan penjualan', enum: SalesOrderStatus })
  @IsOptional()
  @IsEnum(SalesOrderStatus, { message: 'Status sales order tidak valid.' })
  status?: SalesOrderStatus;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID pelanggan', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID staf sales penanggung jawab', example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Sales ID harus berupa bilangan bulat.' })
  salesId?: number;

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
