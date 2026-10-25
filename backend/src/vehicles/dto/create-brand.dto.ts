import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBrandDto {
  @ApiProperty({ example: 'Toyota', description: 'Nama brand / merek' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Japan', description: 'Negara asal brand' })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/...', description: 'URL logo brand' })
  @IsString()
  @IsOptional()
  logoUrl?: string;
}
