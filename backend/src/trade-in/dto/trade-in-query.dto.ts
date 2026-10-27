import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { TradeInStatus } from '@prisma/client';

export class TradeInQueryDto {
  @ApiPropertyOptional({
    description: 'Filter berdasarkan status appraisal tukar tambah',
    enum: TradeInStatus,
  })
  @IsOptional()
  @IsEnum(TradeInStatus)
  status?: TradeInStatus;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Sales Order',
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId?: number;

  @ApiPropertyOptional({
    description: 'Nomor halaman paginasi',
    default: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Jumlah rekaman per halaman',
    default: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 10;
}
