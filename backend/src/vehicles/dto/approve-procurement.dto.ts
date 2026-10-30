import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VehicleStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk Persetujuan Masuk Unit (Gate Approval) oleh Pimpinan/Manajer.
 */
export class ApproveProcurementDto {
  @ApiProperty({
    example: 345000000,
    description: 'Harga penawaran jual OTR showroom resmi (Selling Price IDR)',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  sellingPrice: number;

  @ApiPropertyOptional({
    example: 'Lantai 1 - Hall Utama Slot B3',
    description: 'Lokasi slot fisik penempatan kendaraan di showroom atau gudang display',
  })
  @IsOptional()
  @IsString()
  yardSlotLocation?: string;

  @ApiPropertyOptional({
    enum: VehicleStatus,
    example: VehicleStatus.AVAILABLE,
    description: 'Status awal fisik unit (AVAILABLE jika langsung siap pajang, UNDER_MAINTENANCE jika perlu detailing/rekondisi bengkel)',
  })
  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @ApiPropertyOptional({
    example: 'Persetujuan disahkan: Dokumen lengkap, lulus inspeksi fisik 9.2/10, unit siap dipajang.',
    description: 'Catatan persetujuan dari Manajer / Admin',
  })
  @IsOptional()
  @IsString()
  approvalNotes?: string;
}

/**
 * DTO untuk penolakan pengadaan unit (Gate Rejection).
 */
export class RejectProcurementDto {
  @ApiProperty({
    example: 'Ditolak: Ditemukan indikasi sasis depan pernah dilas ulang pasca tabrakan keras.',
    description: 'Alasan penolakan pengadaan unit',
  })
  @IsString()
  rejectionReason: string;
}
