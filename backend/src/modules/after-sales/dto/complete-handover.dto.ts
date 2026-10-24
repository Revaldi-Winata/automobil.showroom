import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CompleteHandoverDto {
  @ApiPropertyOptional({
    example: {
      exteriorInteriorClean: true,
      toolKitJackSpareTire: true,
      originalRegistrationStnkBpkb: true,
      dualKeysFobVerified: true,
      manualsServiceLogbook: true,
      safetyFirstAidKit: true,
      fuelQuarterTankMinimum: true,
      infotainmentWalkthrough: true,
      signatureCustomerConfirmed: true,
      pdiVerifiedReady: true,
    },
    description: '10-point checklist inspeksi serah terima fisik (JSON object atau string)',
  })
  @IsOptional()
  checklistDocument?: any;

  @ApiPropertyOptional({
    example: '/uploads/handovers/sign-customer-4.png',
    description: 'URL atau data URI tanda tangan digital customer',
  })
  @IsOptional()
  @IsString()
  customerSignUrl?: string;

  @ApiPropertyOptional({
    example: 'Kendaraan diserahterimakan dalam kondisi istimewa dan prima.',
    description: 'Catatan serah terima / berita acara',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: 36,
    description: 'Durasi garansi resmi dalam bulan (default: 36 bulan / 3 tahun)',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  durationMonths?: number;

  @ApiPropertyOptional({
    example: 100000,
    description: 'Batas jarak tempuh garansi (default: 100.000 KM)',
  })
  @IsOptional()
  @IsInt()
  @Min(1000)
  maxMileage?: number;

  @ApiPropertyOptional({
    example: 'Garansi Resmi Dealer 3 Tahun / 100.000 KM Bumper-to-Bumper Warranty',
    description: 'Ketentuan dan cakupan kartu garansi',
  })
  @IsOptional()
  @IsString()
  warrantyTerms?: string;
}
