import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { TransmissionType, FuelType } from '@prisma/client';

export class CreateVariantDto {
  @ApiProperty({ example: 1, description: 'ID Model asosiasi' })
  @IsInt()
  @IsNotEmpty()
  modelId: number;

  @ApiProperty({ example: '2.0 Q HV Modellista TSS', description: 'Nama varian trim kendaraan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 2024, description: 'Tahun rilis varian' })
  @IsInt()
  @IsNotEmpty()
  year: number;

  @ApiPropertyOptional({ example: 1987, description: 'Kapasitas silinder mesin (CC)' })
  @IsInt()
  @IsOptional()
  engineCapacity?: number;

  @ApiProperty({ enum: TransmissionType, example: TransmissionType.CVT })
  @IsEnum(TransmissionType)
  @IsNotEmpty()
  transmission: TransmissionType;

  @ApiProperty({ enum: FuelType, example: FuelType.HYBRID })
  @IsEnum(FuelType)
  @IsNotEmpty()
  fuelType: FuelType;

  @ApiPropertyOptional({ example: 7, description: 'Kapasitas tempat duduk' })
  @IsInt()
  @IsOptional()
  seatCapacity?: number;

  @ApiProperty({ example: 630600000, description: 'Harga dasar OTR rekomendasi varian' })
  @IsNumber()
  @IsNotEmpty()
  basePrice: number;
}
