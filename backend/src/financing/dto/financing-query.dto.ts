import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { FinancingStatus } from '@prisma/client';

export class FinancingQueryDto {
  @ApiPropertyOptional({
    description: 'Filter berdasarkan status aplikasi pembiayaan',
    enum: FinancingStatus,
  })
  @IsOptional()
  @IsEnum(FinancingStatus)
  status?: FinancingStatus;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Sales Order',
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId?: number;

  @ApiPropertyOptional({
    description: 'Nomor halaman untuk paginasi data',
    default: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Jumlah data per halaman',
    default: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 10;
}
