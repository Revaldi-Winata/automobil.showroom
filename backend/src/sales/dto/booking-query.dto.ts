import { IsOptional, IsEnum, IsInt, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { BookingStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk filter pencarian reservasi Booking.
 */
export class BookingQueryDto {
  @ApiPropertyOptional({ description: 'Filter berdasarkan status booking', enum: BookingStatus })
  @IsOptional()
  @IsEnum(BookingStatus, { message: 'Status booking tidak valid.' })
  status?: BookingStatus;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID pelanggan', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiPropertyOptional({ description: 'Filter berdasarkan ID unit kendaraan', example: 1 })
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
