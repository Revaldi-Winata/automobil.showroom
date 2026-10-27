import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

/**
 * DTO untuk membuat kategori suku cadang baru.
 */
export class CreateCategoryDto {
  @ApiProperty({
    description: 'Nama kategori suku cadang (e.g. Fast Moving, Powertrain, Brakes, Electrical)',
    example: 'Fast Moving Maintenance',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Deskripsi kategori suku cadang',
    example: 'Komponen habis pakai untuk servis berkala (filter, oli, busi, kampas rem).',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
