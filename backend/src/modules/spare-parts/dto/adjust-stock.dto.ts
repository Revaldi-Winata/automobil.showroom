import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { StockAdjustmentType } from '@prisma/client';

export class AdjustStockDto {
  @ApiProperty({
    enum: StockAdjustmentType,
    example: StockAdjustmentType.RESTOCK,
    description: 'Tipe penyesuaian stok (RESTOCK, CONSUMPTION_WORK_ORDER, CORRECTION_MANUAL)',
  })
  @IsEnum(StockAdjustmentType)
  @IsNotEmpty()
  type: StockAdjustmentType;

  @ApiProperty({
    example: 20,
    description: 'Delta kuantitas penambahan (positif) atau pengurangan (negatif)',
  })
  @IsInt({ message: 'quantityDelta harus bilangan bulat' })
  quantityDelta: number;

  @ApiPropertyOptional({
    example: 'Penerimaan stok faktur PO-2026-8801 dari Astra Otoparts',
    description: 'Catatan referensi dokumen atau alasan koreksi',
  })
  @IsOptional()
  @IsString()
  referenceNote?: string;
}
