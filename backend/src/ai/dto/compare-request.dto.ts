import { IsArray, ArrayMinSize, ArrayMaxSize, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk permintaan komparasi spesifikasi multi-unit kendaraan.
 */
export class CompareRequestDto {
  @ApiProperty({
    description: 'Daftar ID unit fisik kendaraan yang akan dibandingkan (2 sampai 4 unit)',
    example: [1, 2],
    type: [Number],
  })
  @IsArray()
  @ArrayMinSize(2, { message: 'Minimal harus memilih 2 unit kendaraan untuk dibandingkan.' })
  @ArrayMaxSize(4, { message: 'Maksimal 4 unit kendaraan dalam satu sesi komparasi.' })
  @IsInt({ each: true, message: 'Setiap ID kendaraan harus berupa angka integer valid.' })
  vehicleIds: number[];
}
