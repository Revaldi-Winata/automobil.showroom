import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateModelDto {
  @ApiProperty({ example: 1, description: 'ID Brand asosiasi' })
  @IsInt()
  @IsNotEmpty()
  brandId: number;

  @ApiProperty({ example: 'Kijang Innova Zenix', description: 'Nama model kendaraan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'MPV', description: 'Kategori kendaraan (SUV, MPV, Sedan, Hatchback, dll)' })
  @IsString()
  @IsNotEmpty()
  category: string;
}
