import { IsNotEmpty, IsEnum, IsOptional, IsString, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TestDriveStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk pembaruan status sesi Test Drive
 * (CONFIRMED, RESCHEDULED, CANCELLED).
 */
export class UpdateTestDriveStatusDto {
  @ApiProperty({
    description: 'Status baru sesi uji kendara',
    enum: TestDriveStatus,
    example: TestDriveStatus.CONFIRMED,
  })
  @IsNotEmpty({ message: 'Status test drive wajib disertakan.' })
  @IsEnum(TestDriveStatus, { message: 'Status test drive tidak valid.' })
  status: TestDriveStatus;

  @ApiPropertyOptional({
    description: 'Jadwal baru jika status diubah menjadi RESCHEDULED (Format ISO 8601 UTC)',
    example: '2026-11-02T14:00:00.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Format jadwal penjadwalan ulang harus berupa ISO 8601 string.' })
  rescheduledDate?: string;

  @ApiPropertyOptional({
    description: 'Catatan operasional staf sales terkait konfirmasi atau pembatalan',
    example: 'Unit telah disiapkan di bay penyerahan test drive',
  })
  @IsOptional()
  @IsString({ message: 'Catatan staf sales harus berupa teks.' })
  salesNotes?: string;
}
