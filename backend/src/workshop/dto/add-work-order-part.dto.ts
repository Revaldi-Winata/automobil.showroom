import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, Min } from 'class-validator';

/**
 * DTO untuk alokasi penambahan suku cadang ke dalam Work Order.
 */
export class AddWorkOrderPartDto {
  @ApiProperty({
    description: 'ID Suku cadang yang dialokasikan',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  sparePartId: number;

  @ApiProperty({
    description: 'Jumlah kuantitas suku cadang yang dibutuhkan',
    example: 2,
    default: 1,
  })
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  quantity: number;
}
