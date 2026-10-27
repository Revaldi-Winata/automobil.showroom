import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  IsDateString,
  IsOptional,
  Min,
} from 'class-validator';

/**
 * DTO untuk penerbitan Surat Perintah Kerja (Work Order / SPK Servis) baru.
 */
export class CreateWorkOrderDto {
  @ApiProperty({
    description: 'ID Pelanggan pemilik kendaraan',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  customerId: number;

  @ApiProperty({
    description: 'ID Unit kendaraan yang diservis',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  vehicleId: number;

  @ApiPropertyOptional({
    description: 'ID Teknisi / Mekanik yang ditugaskan',
    example: 4,
  })
  @IsOptional()
  @IsInt()
  assignedMechanicId?: number;

  @ApiProperty({
    description: 'Kilometer aktual kendaraan saat masuk bengkel',
    example: 15420,
  })
  @IsInt()
  @Min(0)
  @IsNotEmpty()
  currentMileage: number;

  @ApiProperty({
    description: 'Keluhan utama pelanggan atau jenis servis yang diminta',
    example: 'Bunyi mendecit pada rem depan saat deselerasi dan getaran saat kecepatan > 80 km/jam.',
  })
  @IsString()
  @IsNotEmpty()
  customerComplaint: string;

  @ApiPropertyOptional({
    description: 'Tanggal dan waktu jadwal pengerjaan servis (ISO 8601, default: now)',
    example: '2026-10-26T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  scheduledDate?: string;
}
