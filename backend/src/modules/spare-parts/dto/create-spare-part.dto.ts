import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateSparePartDto {
  @ApiProperty({ example: '04152-YZZA6', description: 'Nomor part OEM / SKU' })
  @IsString()
  @IsNotEmpty({ message: 'partNumber tidak boleh kosong' })
  partNumber: string;

  @ApiProperty({ example: 'Oil Filter Element Toyota Original', description: 'Nama suku cadang' })
  @IsString()
  @IsNotEmpty({ message: 'name tidak boleh kosong' })
  name: string;

  @ApiProperty({ example: 1, description: 'ID Kategori suku cadang' })
  @IsInt()
  @IsNotEmpty({ message: 'categoryId tidak boleh kosong' })
  categoryId: number;

  @ApiProperty({ example: 25, description: 'Jumlah kuantitas stok awal' })
  @IsInt()
  @Min(0)
  stockQuantity: number;

  @ApiPropertyOptional({ example: 5, default: 5, description: 'Ambang batas minimum peringatan restock' })
  @IsOptional()
  @IsInt()
  @Min(1)
  minStockThreshold?: number;

  @ApiProperty({ example: 85000, description: 'Harga satuan suku cadang (IDR)' })
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({ example: 'PCS', default: 'PCS', description: 'Satuan ukuran (PCS, SET, CAN, LITER)' })
  @IsOptional()
  @IsString()
  unitOfMeasure?: string;
}
