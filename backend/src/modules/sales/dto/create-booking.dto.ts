import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBookingDto {
  @ApiProperty({ example: 1, description: 'ID Unit Kendaraan yang dipesan (harus AVAILABLE)' })
  @IsNotEmpty({ message: 'vehicleId tidak boleh kosong' })
  @Type(() => Number)
  @IsNumber()
  vehicleId: number;

  @ApiPropertyOptional({ example: 5000000, description: 'Besaran nominal Booking Fee / Uang Tanda Jadi dalam Rupiah' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bookingFee?: number;

  @ApiPropertyOptional({ example: 1, description: 'ID Pelanggan (jika sudah ada)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  customerId?: number;

  @ApiPropertyOptional({ example: 'Bambang Sutrisno', description: 'Nama pemesan unit' })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiPropertyOptional({ example: '0811987654', description: 'Nomor WhatsApp pemesan' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'bambang@corp.co.id', description: 'Email pemesan' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 1, description: 'ID Surat Penawaran Resmi / Quotation (jika ada)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  quotationId?: number;

  @ApiPropertyOptional({ example: 'Booking fee ditransfer melalui Virtual Account BCA', description: 'Catatan tambahan' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: '2026-11-01T23:59:59Z',
    description: 'Batas waktu kedaluwarsa lock unit (default 7 hari)',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
