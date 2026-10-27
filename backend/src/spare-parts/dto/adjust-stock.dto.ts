import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { StockAdjustmentType } from '@prisma/client';

/**
 * DTO untuk mutasi stok suku cadang secara manual (Restock atau Koreksi Opname).
 */
export class AdjustStockDto {
  @ApiProperty({
    enum: StockAdjustmentType,
    description: 'Tipe penyesuaian stok (RESTOCK / CORRECTION_MANUAL)',
    example: StockAdjustmentType.RESTOCK,
  })
  @IsEnum(StockAdjustmentType)
  @IsNotEmpty()
  type: StockAdjustmentType;

  @ApiProperty({
    description: 'Besaran selisih kuantitas (Positif untuk penambahan stok, negatif untuk pengurangan manual)',
    example: 20,
  })
  @IsInt()
  @IsNotEmpty()
  quantityDelta: number;

  @ApiPropertyOptional({
    description: 'Catatan alasan atau nomor surat jalan supplier',
    example: 'Penerimaan stok PO #PO-2026-1022 dari PT Astra Otoparts.',
  })
  @IsOptional()
  @IsString()
  referenceNote?: string;
}
