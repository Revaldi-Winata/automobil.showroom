import { IsOptional, IsEnum, IsInt, IsString, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { LeadSource, LeadStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk filter pencarian dan paginasi data prospek CRM.
 */
export class LeadQueryDto {
  @ApiPropertyOptional({ description: 'Filter berdasarkan status pipeline CRM', enum: LeadStatus })
  @IsOptional()
  @IsEnum(LeadStatus, { message: 'Status prospek tidak valid.' })
  status?: LeadStatus;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID staf sales yang ditugaskan', example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Assigned Sales ID harus berupa bilangan bulat.' })
  assignedSalesId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan saluran akuisisi prospek', enum: LeadSource })
  @IsOptional()
  @IsEnum(LeadSource, { message: 'Saluran prospek tidak valid.' })
  source?: LeadSource;

  @ApiPropertyOptional({ description: 'Filter kategori saluran makro (ALL, ONLINE, OFFLINE)', example: 'ONLINE' })
  @IsOptional()
  @IsString()
  channelCategory?: 'ALL' | 'ONLINE' | 'OFFLINE';

  @ApiPropertyOptional({ description: 'Kata kunci pencarian nama atau kontak pelanggan', example: 'Budi' })
  @IsOptional()
  @IsString({ message: 'Search query harus berupa teks.' })
  search?: string;

  @ApiPropertyOptional({ description: 'Nomor halaman paginasi (default 1)', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Halaman harus berupa bilangan bulat.' })
  @Min(1, { message: 'Halaman minimal 1.' })
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Batas jumlah data per halaman (default 10, max 100)', example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Batas limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Batas data minimal 1.' })
  @Max(100, { message: 'Batas data maksimal 100.' })
  limit?: number = 10;
}
