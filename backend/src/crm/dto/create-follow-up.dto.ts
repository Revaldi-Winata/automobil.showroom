import { IsNotEmpty, IsString, IsDateString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk pencatatan jadwal dan hasil interaksi tindak lanjut (Follow-Up) prospek.
 */
export class CreateFollowUpDto {
  @ApiProperty({
    description: 'Jadwal rencana kontak/pertemuan berikutnya (Format ISO 8601 UTC)',
    example: '2026-10-30T10:00:00.000Z',
  })
  @IsNotEmpty({ message: 'Jadwal kontak wajib ditentukan.' })
  @IsDateString({}, { message: 'Format jadwal harus berupa ISO 8601 string.' })
  scheduledDate: string;

  @ApiPropertyOptional({
    description: 'Tanggal aktual kontak dilakukan (jika mencatat interaksi retroaktif)',
    example: '2026-10-25T14:30:00.000Z',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Format tanggal aktual harus berupa ISO 8601 string.' })
  actualDate?: string;

  @ApiProperty({
    description: 'Catatan rangkuman hasil interaksi atau agenda panggilan',
    example: 'Menghubungi pelanggan via telepon untuk mendiskusikan opsi tenor kredit 3 tahun',
  })
  @IsNotEmpty({ message: 'Catatan interaksi wajib diisi.' })
  @IsString({ message: 'Catatan interaksi harus berupa teks.' })
  notes: string;

  @ApiPropertyOptional({
    description: 'Ringkasan hasil (outcome) kontak follow-up',
    example: 'Pelanggan setuju menerima penawaran resmi (Quotation)',
  })
  @IsOptional()
  @IsString({ message: 'Status hasil harus berupa teks.' })
  outcomeStatus?: string;
}
