import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, Min } from 'class-validator';

export class AddWorkOrderPartDto {
  @ApiProperty({ example: 1, description: 'ID Suku Cadang (Spare Part)' })
  @IsInt({ message: 'sparePartId harus bilangan bulat' })
  @IsNotEmpty({ message: 'sparePartId tidak boleh kosong' })
  sparePartId: number;

  @ApiProperty({ example: 4, description: 'Jumlah unit suku cadang yang digunakan' })
  @IsInt({ message: 'quantity harus bilangan bulat' })
  @Min(1, { message: 'quantity minimal 1 unit' })
  quantity: number;

  @ApiPropertyOptional({
    example: 85000,
    description: 'Harga satuan khusus (opsional, jika kosong mengambil unitPrice suku cadang)',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;
}
