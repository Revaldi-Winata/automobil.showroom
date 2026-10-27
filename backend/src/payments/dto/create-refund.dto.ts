import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk pengajuan dan pemrosesan refund pembayaran (khususnya Booking Fee).
 */
export class CreateRefundDto {
  @ApiProperty({
    description: 'Nominal dana yang dikembalikan / di-refund (dalam Rupiah)',
    example: 5000000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  refundAmount: number;

  @ApiProperty({
    description: 'Alasan pengembalian dana / pembatalan transaksi',
    example: 'Pelanggan membatalkan pemesanan dalam masa garansi pembatalan 24 jam.',
  })
  @IsString()
  @IsNotEmpty()
  reason: string;
}
