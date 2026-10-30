import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO untuk pendaftaran foto dokumentasi visual unit masuk.
 */
export class AddInboundPhotoDto {
  @ApiProperty({
    example: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd',
    description: 'URL penyimpanan file foto',
  })
  @IsString()
  @IsNotEmpty()
  photoUrl: string;

  @ApiProperty({
    example: 'front-three-quarter.jpg',
    description: 'Nama file asli foto',
  })
  @IsString()
  @IsNotEmpty()
  fileName: string;

  @ApiProperty({
    example: 2450000,
    description: 'Ukuran file dalam Bytes',
  })
  @Type(() => Number)
  @IsNumber()
  fileSize: number;

  @ApiProperty({
    example: 'image/jpeg',
    description: 'MIME type file',
  })
  @IsString()
  @IsNotEmpty()
  mimeType: string;

  @ApiPropertyOptional({
    example: 'FRONT',
    description: 'Sudut pengambilan foto (FRONT, REAR, INTERIOR, ENGINE, VIN_STAMP)',
  })
  @IsOptional()
  @IsString()
  photoAngle?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Apakah foto ini dijadikan foto utama display katalog',
  })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
