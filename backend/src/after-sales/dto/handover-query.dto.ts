import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { HandoverStatus } from '@prisma/client';

/**
 * DTO query untuk filter dan paginasi data Serah Terima Kendaraan (BASTK).
 */
export class HandoverQueryDto {
  @ApiPropertyOptional({
    enum: HandoverStatus,
    description: 'Filter berdasarkan status serah terima',
  })
  @IsOptional()
  @IsEnum(HandoverStatus)
  status?: HandoverStatus;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID unit kendaraan fisik',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  vehicleId?: number;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Sales Order',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  salesOrderId?: number;
}
