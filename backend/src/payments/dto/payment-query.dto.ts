import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentStatus, PaymentType, PaymentMethod } from '@prisma/client';

export class PaymentQueryDto {
  @ApiPropertyOptional({
    description: 'Filter berdasarkan status pembayaran',
    enum: PaymentStatus,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan tipe pembayaran',
    enum: PaymentType,
  })
  @IsOptional()
  @IsEnum(PaymentType)
  paymentType?: PaymentType;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan metode pembayaran',
    enum: PaymentMethod,
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Filter berdasarkan ID Sales Order',
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId?: number;

  @ApiPropertyOptional({
    description: 'Nomor halaman untuk paginasi',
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
