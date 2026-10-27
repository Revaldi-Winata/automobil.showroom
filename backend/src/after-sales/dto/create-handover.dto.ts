import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsString,
} from 'class-validator';

/**
 * DTO untuk menjadwalkan Serah Terima Kendaraan (BASTK).
 * Menghubungkan Sales Order yang telah lunas dengan jadwal serah terima fisik.
 */
export class CreateHandoverDto {
  @ApiProperty({
    description: 'ID Sales Order yang telah lunas',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  salesOrderId: number;

  @ApiProperty({
    description: 'Tanggal dan waktu rencana serah terima unit (ISO 8601)',
    example: '2026-10-30T10:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  scheduledDate: string;

  @ApiPropertyOptional({
    description: 'Catatan awal persiapan pengiriman atau serah terima unit',
    example: 'Pemasangan kaca film 60% dan plat nomor sementara.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
