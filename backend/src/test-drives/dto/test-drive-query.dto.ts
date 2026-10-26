import { IsOptional, IsEnum, IsInt, IsString, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TestDriveStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk filter dan pencarian jadwal sesi Test Drive.
 */
export class TestDriveQueryDto {
  @ApiPropertyOptional({ description: 'Filter berdasarkan status sesi test drive', enum: TestDriveStatus })
  @IsOptional()
  @IsEnum(TestDriveStatus, { message: 'Status test drive tidak valid.' })
  status?: TestDriveStatus;

  @ApiPropertyOptional({ description: 'Filter tanggal pelaksanaan (Format YYYY-MM-DD)', example: '2026-11-01' })
  @IsOptional()
  @IsString({ message: 'Filter tanggal harus berupa teks tanggal YYYY-MM-DD.' })
  date?: string;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID staf sales yang mendampingi', example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Assigned Sales ID harus berupa bilangan bulat.' })
  assignedSalesId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID pelanggan', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID unit kendaraan showroom', example: 1 })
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
