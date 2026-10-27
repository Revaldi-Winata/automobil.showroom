import { IsNotEmpty, IsString, IsOptional, IsInt } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk permintaan percakapan dengan AI Vehicle Assistant.
 */
export class ChatRequestDto {
  @ApiPropertyOptional({ description: 'ID sesi obrolan (UUID) untuk melanjutkan percakapan' })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiProperty({ description: 'Pesan pertanyaan dari calon pelanggan', example: 'Saya mencari SUV keluarga 7-seater di bawah 500 juta' })
  @IsNotEmpty()
  @IsString()
  message: string;

  @ApiPropertyOptional({ description: 'ID Customer jika pengguna telah terautentikasi' })
  @IsOptional()
  @IsInt()
  customerId?: number;
}
