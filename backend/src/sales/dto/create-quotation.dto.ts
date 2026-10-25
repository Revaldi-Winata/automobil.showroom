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
 * Data Transfer Object untuk penerbitan surat penawaran harga resmi (Quotation).
 * Mematuhi Invariant TC-FIN-01: Diskon <= Rp 5.000.000 otomatis disetujui (ISSUED),
 * sedangkan diskon > Rp 5.000.000 berstatus DRAFT dan memerlukan approval Sales Manager.
 */
export class CreateQuotationDto {
  @ApiProperty({ description: 'ID prospek (Lead) penerima penawaran', example: 1 })
  @IsNotEmpty({ message: 'Lead ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Lead ID harus berupa bilangan bulat.' })
  leadId: number;

  @ApiProperty({ description: 'ID unit fisik kendaraan showroom', example: 1 })
  @IsNotEmpty({ message: 'Vehicle ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  vehicleId: number;

  @ApiPropertyOptional({
    description: 'Harga dasar kendaraan (jika dikustomisasi, default mengambil harga katalog unit)',
    example: 473600000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Vehicle price harus berupa angka.' })
  @Min(0, { message: 'Vehicle price tidak boleh negatif.' })
  vehiclePrice?: number;

  @ApiPropertyOptional({
    description: 'Nominal potongan diskon dalam IDR (Ambang batas TC-FIN-01: Rp 5.000.000)',
    example: 3000000,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Discount amount harus berupa angka.' })
  @Min(0, { message: 'Discount amount tidak boleh negatif.' })
  discountAmount?: number = 0;

  @ApiPropertyOptional({
    description: 'Estimasi nilai tukar tambah (Trade-In Allowance) dalam IDR',
    example: 100000000,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Estimated trade-in harus berupa angka.' })
  @Min(0, { message: 'Estimated trade-in tidak boleh negatif.' })
  estimatedTradeIn?: number = 0;

  @ApiPropertyOptional({
    description: 'Masa berlaku penawaran (Format ISO 8601 UTC, default 14 hari ke depan)',
    example: '2026-11-15T23:59:59.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Valid until harus berupa ISO 8601 string.' })
  validUntil?: string;

  @ApiPropertyOptional({
    description: 'Catatan tambahan atau klausul khusus penawaran',
    example: 'Termasuk paket servis gratis 3 tahun atau 50.000 KM',
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
