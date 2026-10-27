import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsDateString,
  IsObject,
} from 'class-validator';

/**
 * DTO untuk penyelesaian Serah Terima Kendaraan (BASTK).
 * Memuat dokumen checklist digital 10-titik inspeksi fisik & administratif.
 */
export class CompleteHandoverDto {
  @ApiPropertyOptional({
    description: 'Tanggal aktual serah terima fisik (default: waktu sekarang)',
    example: '2026-10-30T10:45:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  actualHandoverDate?: string;

  @ApiProperty({
    description: 'Dokumen checklist digital 10-titik protokol serah terima',
    example: {
      cleanliness: true,
      toolKit: true,
      registrationDoc: true,
      duplicateKeys: true,
      manualBook: true,
      firstAidKit: true,
      fuelQuarter: true,
      featureDemo: true,
      physicalInspection: true,
      signCustomer: true,
    },
  })
  @IsObject()
  checklist: Record<string, any>;

  @ApiPropertyOptional({
    description: 'URL atau data string tanda tangan digital serah terima konsumen',
    example: 'data:image/svg+xml;base64,...',
  })
  @IsOptional()
  @IsString()
  customerSignUrl?: string;

  @ApiPropertyOptional({
    description: 'Catatan akhir serah terima',
    example: 'Seluruh perlengkapan lengkap, unit diterima dalam kondisi prima oleh konsumen.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
