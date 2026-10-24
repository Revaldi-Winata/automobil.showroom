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

export class CreateQuotationDto {
  @ApiProperty({ example: 1, description: 'ID Lead yang menerima penawaran' })
  @IsNotEmpty({ message: 'leadId tidak boleh kosong' })
  @Type(() => Number)
  @IsNumber()
  leadId: number;

  @ApiProperty({ example: 1, description: 'ID Kendaraan yang ditawarkan' })
  @IsNotEmpty({ message: 'vehicleId tidak boleh kosong' })
  @Type(() => Number)
  @IsNumber()
  vehicleId: number;

  @ApiPropertyOptional({ example: 10000000, description: 'Potongan diskon dalam Rupiah' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ example: 150000000, description: 'Estimasi nilai tukar tambah (Trade-In)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  estimatedTradeIn?: number;

  @ApiPropertyOptional({
    example: '2026-11-05T23:59:59Z',
    description: 'Batas akhir masa berlaku penawaran harga',
  })
  @IsOptional()
  @IsDateString()
  validUntil?: string;

  @ApiPropertyOptional({ example: 'Promo khusus pameran IIMS', description: 'Catatan penawaran' })
  @IsOptional()
  @IsString()
  notes?: string;
}
