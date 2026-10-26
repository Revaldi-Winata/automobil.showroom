import {
  IsNotEmpty,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Data Transfer Object untuk reservasi penguncian unit fisik kendaraan (Booking).
 * Mematuhi Invariant TC-INV-01 dan TC-INV-02: unit wajib AVAILABLE,
 * mutasi status ke RESERVED dieksekusi dalam transaksi atomik prisma.$transaction,
 * dan menolak unit yang sedang berstatus RESERVED atau SOLD.
 */
export class CreateBookingDto {
  @ApiProperty({ description: 'ID unit fisik kendaraan showroom yang dipesan', example: 1 })
  @IsNotEmpty({ message: 'Vehicle ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  vehicleId: number;

  @ApiPropertyOptional({
    description: 'ID master data pelanggan (wajib jika diproses oleh Staf Sales atas nama pelanggan)',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiPropertyOptional({
    description: 'ID surat penawaran rujukan (Quotation) yang telah disepakati',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Quotation ID harus berupa bilangan bulat.' })
  quotationId?: number;

  @ApiProperty({
    description: 'Besaran nominal tanda jadi (Booking Fee / Uang Titipan) dalam IDR',
    example: 5000000,
  })
  @IsNotEmpty({ message: 'Booking fee wajib disertakan.' })
  @Type(() => Number)
  @IsNumber({}, { message: 'Booking fee harus berupa angka.' })
  @Min(1000000, { message: 'Booking fee minimal sebesar Rp 1.000.000.' })
  bookingFee: number;

  @ApiPropertyOptional({
    description: 'Batas waktu kedaluwarsa penguncian unit (Format ISO 8601 UTC, default 7 hari kerja)',
    example: '2026-11-05T23:59:59.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Expires at harus berupa ISO 8601 string.' })
  expiresAt?: string;

  @ApiPropertyOptional({
    description: 'Catatan tambahan terkait kesepakatan pemesanan unit',
    example: 'Pelanggan meminta plat nomor genap wilayah Jakarta Selatan',
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
