import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { WorkOrderStatus } from '@prisma/client';

/**
 * DTO query untuk filter dan pencarian Work Order bengkel.
 */
export class WorkOrderQueryDto {
  @ApiPropertyOptional({
    enum: WorkOrderStatus,
    description: 'Filter berdasarkan status Work Order',
  })
  @IsOptional()
  @IsEnum(WorkOrderStatus)
  status?: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Pelanggan',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  customerId?: number;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Kendaraan',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  vehicleId?: number;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Mekanik yang ditugaskan',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  assignedMechanicId?: number;
}
