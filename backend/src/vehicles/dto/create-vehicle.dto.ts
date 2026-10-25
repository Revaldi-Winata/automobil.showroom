import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({ example: 1, description: 'ID Varian spesifikasi teknis kendaraan' })
  @IsInt()
  @IsNotEmpty()
  variantId: number;

  @ApiProperty({ example: 'MH1KF1234PK998877', description: 'Nomor Rangka (VIN) unik' })
  @IsString()
  @IsNotEmpty()
  vin: string;

  @ApiProperty({ example: 'M20A-FXS-987654', description: 'Nomor Mesin unik' })
  @IsString()
  @IsNotEmpty()
  engineNumber: string;

  @ApiPropertyOptional({ example: 'B 1234 SSX', description: 'Nomor Plat Polisi' })
  @IsString()
  @IsOptional()
  plateNumber?: string;

  @ApiProperty({ example: 'Platinum White Pearl', description: 'Warna eksterior unit' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiPropertyOptional({ example: 0, description: 'Kilometer jarak tempuh (Odometer)' })
  @IsInt()
  @IsOptional()
  odometer?: number;

  @ApiProperty({ example: 2024, description: 'Tahun pembuatan unit fisik' })
  @IsInt()
  @IsNotEmpty()
  manufactureYear: number;

  @ApiProperty({ example: 630600000, description: 'Harga penawaran unit di showroom' })
  @IsNumber()
  @IsNotEmpty()
  price: number;

  @ApiPropertyOptional({ example: 'Unit showroom ready condition', description: 'Catatan kondisi unit' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: false, description: 'Tandai jika unit merupakan hasil trade-in' })
  @IsBoolean()
  @IsOptional()
  isTradeInStock?: boolean;

  @ApiPropertyOptional({
    example: ['https://images.unsplash.com/photo-1619767886558-efdc259cde1a'],
    description: 'Daftar URL foto kendaraan (Foto pertama akan menjadi foto utama)',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];
}
