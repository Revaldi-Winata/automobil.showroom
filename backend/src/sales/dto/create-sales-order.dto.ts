import {
  IsNotEmpty,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Data Transfer Object untuk penerbitan surat pesanan kendaraan resmi (Sales Order)
 * berdasarkan unit yang telah dikunci melalui transaksi Booking.
 */
export class CreateSalesOrderDto {
  @ApiProperty({ description: 'ID transaksi Booking rujukan yang telah terkonfirmasi', example: 1 })
  @IsNotEmpty({ message: 'Booking ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Booking ID harus berupa bilangan bulat.' })
  bookingId: number;

  @ApiPropertyOptional({
    description: 'Biaya tambahan aksesoris / administrasi pengurusan surat kendaraan dalam IDR',
    example: 2500000,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Additional costs harus berupa angka.' })
  @Min(0, { message: 'Biaya tambahan tidak boleh negatif.' })
  additionalCosts?: number = 0;

  @ApiPropertyOptional({
    description: 'ID staf sales yang menangani order (default: user aktif jika staf sales)',
    example: 4,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Sales ID harus berupa bilangan bulat.' })
  salesId?: number;

  @ApiPropertyOptional({
    description: 'Catatan tambahan terkait pengiriman atau klausul pembayaran order',
    example: 'Pelunasan sisa tagihan via transfer bank sebelum serah terima unit',
  })
  @IsOptional()
  @IsString({ message: 'Catatan order harus berupa teks.' })
  orderNotes?: string;
}
