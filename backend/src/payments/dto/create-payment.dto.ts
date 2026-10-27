import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod, PaymentType } from '@prisma/client';

/**
 * DTO untuk pencatatan transaksi pembayaran (Booking Fee, DP, Pelunasan, Jasa Servis).
 */
export class CreatePaymentDto {
  @ApiPropertyOptional({
    description: 'ID Sales Order terkait (wajib jika pembayaran unit kendaraan)',
    example: 1,
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId?: number;

  @ApiPropertyOptional({
    description: 'ID Work Order terkait (jika pembayaran servis bengkel)',
    example: null,
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  workOrderId?: number;

  @ApiProperty({
    description: 'Nominal pembayaran dalam Rupiah',
    example: 50000000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  amount: number;

  @ApiProperty({
    description: 'Tipe pos pembayaran',
    enum: PaymentType,
    example: PaymentType.DOWN_PAYMENT,
  })
  @IsEnum(PaymentType)
  @IsNotEmpty()
  paymentType: PaymentType;

  @ApiProperty({
    description: 'Metode pembayaran',
    enum: PaymentMethod,
    example: PaymentMethod.BANK_TRANSFER,
  })
  @IsEnum(PaymentMethod)
  @IsNotEmpty()
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Tautan / nama file bukti transfer atau resi transaksi kasir',
    example: 'https://storage.automobil.com/receipts/proof-so-001.jpg',
  })
  @IsOptional()
  @IsString()
  referenceProof?: string;
}
