import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsNumber,
  Min,
  IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk pendaftaran suku cadang baru di sistem bengkel.
 */
export class CreateSparePartDto {
  @ApiProperty({
    description: 'Nomor part unik OEM (e.g. 04152-YZZA6)',
    example: '04152-YZZA6',
  })
  @IsString()
  @IsNotEmpty()
  partNumber: string;

  @ApiProperty({
    description: 'Nama komponen suku cadang',
    example: 'Filter Oli Mesin Toyota Genuine',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'ID Kategori suku cadang',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  categoryId: number;

  @ApiPropertyOptional({
    description: 'Kuantitas stok awal yang dimasukkan',
    example: 50,
    default: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  initialStock?: number;

  @ApiPropertyOptional({
    description: 'Batas kuantitas minimum peringatan restock (Safety stock threshold)',
    example: 10,
    default: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  minStockThreshold?: number;

  @ApiProperty({
    description: 'Harga satuan suku cadang (IDR)',
    example: 85000,
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unitPrice: number;

  @ApiPropertyOptional({
    description: 'Satuan unit (e.g. PCS, Set, Liter, Botol)',
    example: 'PCS',
    default: 'PCS',
  })
  @IsOptional()
  @IsString()
  unitOfMeasure?: string;
}
