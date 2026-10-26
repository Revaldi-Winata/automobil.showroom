import { IsNotEmpty, IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk penyelesaian sesi Test Drive beserta rekam feedback pelanggan
 * dan rekomendasi tindak lanjut komersial (prospek quotation).
 */
export class CompleteTestDriveDto {
  @ApiProperty({
    description: 'Ulasan dan kesan berkendara yang disampaikan oleh pelanggan',
    example: 'Kenyamanan suspensi dan kesenyapan kabin sangat baik, tertarik warna putih',
  })
  @IsNotEmpty({ message: 'Feedback pelanggan wajib dicatat setelah sesi selesai.' })
  @IsString({ message: 'Feedback pelanggan harus berupa teks.' })
  customerFeedback: string;

  @ApiPropertyOptional({
    description: 'Catatan observasi staf sales pendamping',
    example: 'Pelanggan meminta rincian diskon dan simulasi leasing tenor 3 tahun',
  })
  @IsOptional()
  @IsString({ message: 'Catatan sales harus berupa teks.' })
  salesNotes?: string;

  @ApiPropertyOptional({
    description: 'Apakah prospek bersedia langsung dilanjutkan ke penerbitan penawaran resmi (Quotation)',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'Indikator proceedToQuotation harus bernilai boolean.' })
  proceedToQuotation?: boolean;
}
